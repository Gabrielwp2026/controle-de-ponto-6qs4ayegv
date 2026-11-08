///
/// Rota customizada: POST /backend/v1/teams/set-members
///
/// Permite à liderança definir exatamente os membros de sua própria equipe.
/// Agentes alocados que estiverem em outras equipes são automaticamente
/// removidos dessas outras equipes como parte da operação lógica.
///
/// Runtime: goja (PocketBase pb_hooks) — JavaScript puro, sem import/export,
/// sem setTimeout, sem setInterval, sem pacotes nativos.
/// Toda a lógica vive DENTRO do callback da rota (pool JSVM isolado).
///

routerAdd('POST', '/backend/v1/teams/set-members', (e) => {
  var callerId = ''
  var teamId = ''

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
    // Regra 2: Chamante com role = 'lideranca' e status = 'ativo', senão 403
    // Comparar valores de campos com getString, nunca igualdade estrita em objetos.
    // -------------------------------------------------------------------------
    var callerRole = auth.getString('role')
    var callerStatus = auth.getString('status')
    if (callerRole !== 'lideranca' || callerStatus !== 'ativo') {
      throw new ForbiddenError('Você não tem permissão para esta ação.')
    }

    // -------------------------------------------------------------------------
    // Regra 3: teamId deve ser fornecido e memberIds deve ser um array, senão 400
    // Request body: teamId (string, required) and memberIds (array of user id strings,
    // required, may be empty to remove everyone).
    // -------------------------------------------------------------------------
    var info = e.requestInfo()
    var body = info && info.body ? info.body : {}

    if (
      body.teamId === undefined ||
      body.teamId === null ||
      typeof body.teamId !== 'string' ||
      body.teamId.trim() === '' ||
      body.memberIds === undefined ||
      body.memberIds === null ||
      !Array.isArray(body.memberIds)
    ) {
      throw new BadRequestError('Dados inválidos.')
    }

    teamId = body.teamId.trim()

    // Validação de tipo de cada elemento de memberIds (devem ser strings)
    for (var i = 0; i < body.memberIds.length; i++) {
      if (typeof body.memberIds[i] !== 'string') {
        throw new BadRequestError('Dados inválidos.')
      }
    }

    // -------------------------------------------------------------------------
    // Regra 4: A equipe deve existir, senão 404
    // -------------------------------------------------------------------------
    var targetTeam = null
    try {
      targetTeam = e.app.findRecordById('teams', teamId)
    } catch (_) {
      targetTeam = null
    }

    if (!targetTeam) {
      throw new NotFoundError('Equipe não encontrada.')
    }

    // -------------------------------------------------------------------------
    // Regra 5: callerId deve ser igual ao campo leader dessa equipe, senão 403
    // Usar targetTeam.getString('leader')
    // -------------------------------------------------------------------------
    var teamLeader = targetTeam.getString('leader')
    if (teamLeader !== callerId) {
      throw new ForbiddenError('Você só pode alterar as suas próprias equipes.')
    }

    // -------------------------------------------------------------------------
    // Regra 6: Deduplicar memberIds. Cada id deve pertencer a um usuário com
    // role = 'usuario' e status = 'ativo', senão 400 com "A equipe só pode ter agentes ativos."
    // -------------------------------------------------------------------------
    var uniqueMemberIds = []
    var seenIds = {}
    var targetMembersMap = {} // Para lookup rápido O(1) de agentes que estarão na equipe alvo

    for (var j = 0; j < body.memberIds.length; j++) {
      var rawId = body.memberIds[j].trim()
      if (rawId === '') {
        throw new BadRequestError('A equipe só pode ter agentes ativos.')
      }
      if (!seenIds[rawId]) {
        seenIds[rawId] = true
        uniqueMemberIds.push(rawId)
        targetMembersMap[rawId] = true
      }
    }

    // Mapear dados dos agentes válidos (para construir resposta moved com nome do agente)
    var agentNamesMap = {}
    for (var k = 0; k < uniqueMemberIds.length; k++) {
      var agentId = uniqueMemberIds[k]
      var agentRecord = null
      try {
        agentRecord = e.app.findRecordById('users', agentId)
      } catch (_) {
        agentRecord = null
      }

      if (!agentRecord) {
        throw new BadRequestError('A equipe só pode ter agentes ativos.')
      }

      var aRole = agentRecord.getString('role')
      var aStatus = agentRecord.getString('status')
      if (aRole !== 'usuario' || aStatus !== 'ativo') {
        throw new BadRequestError('A equipe só pode ter agentes ativos.')
      }

      agentNamesMap[agentId] = agentRecord.getString('name')
    }

    // -------------------------------------------------------------------------
    // Ação: como uma operação lógica única
    // - Para cada agente em memberIds, encontrar TODAS as outras equipes
    //   (qualquer líder, qualquer status, excluindo targetTeam) cujos members
    //   contenham esse agente, e remover o agente dessas equipes, mantendo os
    //   demais membros intactos.
    // - Definir os members de targetTeam exatamente como os memberIds recebidos.
    // - Não alterar nome, líder ou status de nenhuma equipe.
    //
    // Resposta: 200 com:
    // movedCount (número de agentes retirados de outra equipe)
    // moved (lista onde cada item tem: id, name, teamName de onde veio)
    // Agentes que não estavam em nenhuma outra equipe NÃO aparecem em moved.
    //
    // Se algum salvamento falhar no meio, parar e responder 500 após logar qual
    // equipe estava sendo salva.
    // -------------------------------------------------------------------------

    // Carregar todas as outras equipes (qualquer líder, qualquer status, id != targetTeam.id)
    var allOtherTeams = []
    try {
      allOtherTeams = e.app.findRecordsByFilter(
        'teams',
        "id != '" + targetTeam.id.replace(/'/g, "\\'") + "'",
        '',
        0,
        0,
      )
    } catch (_) {
      allOtherTeams = []
    }

    var moved = []
    var movedAgentsLookup = {} // Para contar unique agents moved em movedCount
    var otherTeamsToSave = [] // Lista de { teamRecord: Record, newMembers: string[] }

    for (var m = 0; m < allOtherTeams.length; m++) {
      var otherTeam = allOtherTeams[m]
      var otherMembers = otherTeam.getStringSlice('members') || []
      var hasAnyTargetAgent = false
      var filteredMembers = []

      for (var n = 0; n < otherMembers.length; n++) {
        var currentMemberId = otherMembers[n]
        if (targetMembersMap[currentMemberId]) {
          hasAnyTargetAgent = true
          movedAgentsLookup[currentMemberId] = true
          moved.push({
            id: currentMemberId,
            name: agentNamesMap[currentMemberId] || '',
            teamName: otherTeam.getString('name'),
          })
        } else {
          filteredMembers.push(currentMemberId)
        }
      }

      if (hasAnyTargetAgent) {
        otherTeamsToSave.push({
          teamRecord: otherTeam,
          newMembers: filteredMembers,
        })
      }
    }

    var movedCount = Object.keys(movedAgentsLookup).length

    // Executar os salvamentos.
    // Se qualquer save falhar: registrar qual equipe falhou e lançar 500 customizado.
    var currentSavingTeamId = ''
    try {
      // 1. Atualizar outras equipes que perderam membros
      for (var s = 0; s < otherTeamsToSave.length; s++) {
        var item = otherTeamsToSave[s]
        currentSavingTeamId = item.teamRecord.id
        item.teamRecord.set('members', item.newMembers)
        e.app.save(item.teamRecord)
      }

      // 2. Atualizar a equipe alvo com os memberIds exatos
      currentSavingTeamId = targetTeam.id
      targetTeam.set('members', uniqueMemberIds)
      e.app.save(targetTeam)
    } catch (saveErr) {
      var saveErrType = saveErr && saveErr.name ? saveErr.name : typeof saveErr
      console.error(
        'teams.setMembers: erro ao salvar equipe (' +
          saveErrType +
          ') failedTeamId=' +
          currentSavingTeamId +
          ' callerId=' +
          callerId +
          ' targetTeamId=' +
          teamId,
      )
      throw new InternalServerError('Não foi possível atualizar a equipe. Tente novamente.')
    }

    // -------------------------------------------------------------------------
    // Resposta de sucesso (200)
    // -------------------------------------------------------------------------
    return e.json(200, {
      movedCount: movedCount,
      moved: moved,
    })
  } catch (err) {
    // Erros HTTP conhecidos (400, 401, 403, 404, 500 já criados com mensagem apropriada)
    if (err && typeof err.status === 'number') {
      throw err
    }

    // Erros inesperados
    var errorType = err && err.name ? err.name : typeof err
    console.error(
      'teams.setMembers: erro inesperado (' +
        errorType +
        ') callerId=' +
        callerId +
        ' teamId=' +
        teamId,
    )

    throw new InternalServerError('Não foi possível atualizar a equipe. Tente novamente.')
  }
})
