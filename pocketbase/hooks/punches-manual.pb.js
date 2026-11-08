///
/// Rota customizada: POST /backend/v1/punches/manual
///
/// Permite à liderança ativa lançar batidas manuais para agentes (role=usuario, status=ativo).
/// Toda a lógica vive DENTRO do callback da rota (pool JSVM isolado).
///
/// Runtime: goja (PocketBase pb_hooks) — JavaScript puro, sem import/export,
/// sem setTimeout, sem pacotes nativos.
///

routerAdd('POST', '/backend/v1/punches/manual', (e) => {
  // Variáveis para log seguro em caso de erro inesperado
  var callerId = ''
  var targetUserId = ''

  try {
    // -------------------------------------------------------------------------
    // Regra 1: Chamante autenticado, senão 401
    // -------------------------------------------------------------------------
    var auth = e.auth
    if (!auth || !auth.id || auth.id === '') {
      throw new UnauthorizedError('Faça login para continuar.')
    }
    callerId = auth.id

    // -------------------------------------------------------------------------
    // Regra 2: Chamante com role igual a lideranca e status igual a ativo, senão 403
    // -------------------------------------------------------------------------
    var callerRole = auth.getString('role')
    var callerStatus = auth.getString('status')
    if (callerRole !== 'lideranca' || callerStatus !== 'ativo') {
      throw new ForbiddenError('Você não tem permissão para esta ação.')
    }

    // -------------------------------------------------------------------------
    // Regra 3: Todos os campos do corpo presentes, senão 400
    // -------------------------------------------------------------------------
    var info = e.requestInfo()
    var body = info && info.body ? info.body : {}

    if (
      body.userId === undefined ||
      body.userId === null ||
      body.type === undefined ||
      body.type === null ||
      body.dateKey === undefined ||
      body.dateKey === null ||
      body.time === undefined ||
      body.time === null ||
      body.reason === undefined ||
      body.reason === null
    ) {
      throw new BadRequestError('Preencha todos os campos.')
    }

    if (
      typeof body.userId !== 'string' ||
      typeof body.type !== 'string' ||
      typeof body.dateKey !== 'string' ||
      typeof body.time !== 'string' ||
      typeof body.reason !== 'string'
    ) {
      throw new BadRequestError('Preencha todos os campos.')
    }

    var userIdRaw = body.userId.trim()
    var typeRaw = body.type.trim()
    var dateKeyRaw = body.dateKey.trim()
    var timeRaw = body.time.trim()
    var reasonRaw = body.reason.trim()

    if (userIdRaw === '' || typeRaw === '' || dateKeyRaw === '' || timeRaw === '') {
      throw new BadRequestError('Preencha todos os campos.')
    }

    targetUserId = userIdRaw

    // -------------------------------------------------------------------------
    // Regra 4: type em entrada, saida, pausa_cafe, ajuda_administrativa,
    //          pessoal, almoco, pausa_bh_plus, senão 400
    // -------------------------------------------------------------------------
    var TIPOS_VALIDOS = {
      entrada: true,
      saida: true,
      pausa_cafe: true,
      ajuda_administrativa: true,
      pessoal: true,
      almoco: true,
      pausa_bh_plus: true,
    }
    if (!TIPOS_VALIDOS[typeRaw]) {
      throw new BadRequestError('Tipo de batida inválido.')
    }

    // -------------------------------------------------------------------------
    // Regra 5: dateKey data de calendário válida em yyyy-MM-dd e
    //          time HH:mm:ss válidos, senão 400
    // -------------------------------------------------------------------------
    var dateKeyMatch = dateKeyRaw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!dateKeyMatch) {
      throw new BadRequestError('Data ou horário inválidos.')
    }
    var year = parseInt(dateKeyMatch[1], 10)
    var month = parseInt(dateKeyMatch[2], 10) // 1..12
    var day = parseInt(dateKeyMatch[3], 10) // 1..31
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      throw new BadRequestError('Data ou horário inválidos.')
    }

    // Validação de calendário real (anos bissextos, meses com 30/31 dias)
    var isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    var daysInMonth = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    if (day > daysInMonth[month]) {
      throw new BadRequestError('Data ou horário inválidos.')
    }

    var timeMatch = timeRaw.match(/^(\d{2}):(\d{2}):(\d{2})$/)
    if (!timeMatch) {
      throw new BadRequestError('Data ou horário inválidos.')
    }
    var hour = parseInt(timeMatch[1], 10)
    var minute = parseInt(timeMatch[2], 10)
    var second = parseInt(timeMatch[3], 10)
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
      throw new BadRequestError('Data ou horário inválidos.')
    }

    // -------------------------------------------------------------------------
    // Regra 6: reason, após trim, entre 5 e 200 caracteres, senão 400
    // -------------------------------------------------------------------------
    if (reasonRaw.length < 5 || reasonRaw.length > 200) {
      throw new BadRequestError('Informe o motivo do lançamento.')
    }

    // -------------------------------------------------------------------------
    // Regra 7: Usuário alvo existe, senão 404
    // -------------------------------------------------------------------------
    var targetUser = null
    try {
      targetUser = e.app.findRecordById('users', targetUserId)
    } catch (_) {
      targetUser = null
    }
    if (!targetUser) {
      throw new NotFoundError('Agente não encontrado.')
    }

    // -------------------------------------------------------------------------
    // Regra 8: Usuário alvo com role usuario e status ativo, senão 400
    // -------------------------------------------------------------------------
    var targetRole = targetUser.getString('role')
    var targetStatus = targetUser.getString('status')
    if (targetRole !== 'usuario' || targetStatus !== 'ativo') {
      throw new BadRequestError('O lançamento só é permitido para agentes ativos.')
    }

    // -------------------------------------------------------------------------
    // Regra 9: Timestamp lido de dateKey+time como hora local America/Sao_Paulo
    //          e convertido a UTC somando 3 horas (Brasil sem horário de verão).
    //          Se maior que a hora atual do servidor, 400
    // -------------------------------------------------------------------------
    var localUtcMs = Date.UTC(year, month - 1, day, hour, minute, second, 0)
    var punchUtcMs = localUtcMs + 3 * 60 * 60 * 1000
    var nowUtcMs = new Date().getTime()

    if (punchUtcMs > nowUtcMs) {
      throw new BadRequestError('O horário não pode estar no futuro.')
    }

    var punchIsoString = new Date(punchUtcMs).toISOString()

    // -------------------------------------------------------------------------
    // Regra 10: Se já existe batida do mesmo usuário alvo com exatamente este
    //           timestamp, 409
    // -------------------------------------------------------------------------
    // Busca registros do usuário na mesma dataKey para comparação precisa
    // findRecordsByFilter(collectionName, filter, sort, limit, offset)
    var existingPunches = []
    try {
      var filterStr =
        "userId = '" +
        targetUserId.replace(/'/g, "\\'") +
        "' && dateKey = '" +
        dateKeyRaw.replace(/'/g, "\\'") +
        "'"
      existingPunches = e.app.findRecordsByFilter('punches', filterStr, '', 100, 0)
    } catch (_) {
      existingPunches = []
    }

    for (var i = 0; i < existingPunches.length; i++) {
      var p = existingPunches[i]
      var dt = p.getDateTime('timestamp')
      var dtMs = dt ? dt.getTime() : 0
      // Compara em segundos (ou milissegundos)
      if (Math.floor(dtMs / 1000) === Math.floor(punchUtcMs / 1000)) {
        throw new ConflictError('Já existe uma batida deste agente neste horário.')
      }
    }

    // -------------------------------------------------------------------------
    // Ação: criar registro em punches
    // -------------------------------------------------------------------------
    var punchesCol = e.app.findCollectionByNameOrId('punches')
    var newPunch = new Record(punchesCol)

    newPunch.set('userId', targetUserId)
    newPunch.set('type', typeRaw)
    newPunch.set('timestamp', punchIsoString)
    newPunch.set('dateKey', dateKeyRaw)
    newPunch.set('isManual', true)
    newPunch.set('manualBy', callerId)
    newPunch.set('manualReason', reasonRaw)

    // Deixar editedBy, editedAt, originalType, originalTimestamp e editReason vazios
    newPunch.set('editedBy', null)
    newPunch.set('editedAt', null)
    newPunch.set('originalType', null)
    newPunch.set('originalTimestamp', null)
    newPunch.set('editReason', null)

    e.app.save(newPunch)

    // -------------------------------------------------------------------------
    // Resposta: status 200 com campo punchId
    // -------------------------------------------------------------------------
    return e.json(200, {
      punchId: newPunch.id,
    })
  } catch (err) {
    // Erros conhecidos da API (400, 401, 403, 404, 409 etc.)
    if (err && typeof err.status === 'number') {
      throw err
    }

    // Erro inesperado: logar apenas tipo do erro, id do chamante e userId alvo (NUNCA motivo)
    var errorType = err && err.name ? err.name : typeof err
    console.error(
      'punches.manual: erro inesperado (' +
        errorType +
        ') callerId=' +
        callerId +
        ' targetUserId=' +
        targetUserId,
    )

    throw new InternalServerError('Não foi possível lançar a batida. Tente novamente.')
  }
})
