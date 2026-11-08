///
/// Rota customizada: POST /backend/v1/users/reset-password
///
/// Redefine a senha de um usuário (sem exigir a senha antiga), gerando uma
/// senha temporária que é devolvida APENAS na resposta 200 — nunca em logs,
/// coleções ou mensagens de erro. Marca mustChangePassword = true no alvo.
///
/// Runtime: goja (PocketBase pb_hooks) — JavaScript puro, sem import/export,
/// sem setTimeout, sem pacotes nativos. Toda a lógica vive dentro do callback
/// da rota (a JSVM executa callbacks em pools separados).
///

routerAdd('POST', '/backend/v1/users/reset-password', (e) => {
  // Alfabeto sem caracteres ambíguos (0, O, 1, l, I).
  var ALFABETO = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  var TAMANHO = 12

  var userId = ''

  try {
    // --- 1. Autenticação ---
    var auth = e.auth
    if (!auth || !auth.id || auth.id === '') {
      throw new UnauthorizedError('Faça login para continuar.')
    }

    // --- 2. Papel e status do chamador ---
    var ehLiderancaAtiva =
      auth.getString('role') === 'lideranca' && auth.getString('status') === 'ativo'
    if (!ehLiderancaAtiva) {
      throw new ForbiddenError('Você não tem permissão para esta ação.')
    }

    // --- 3. userId informado ---
    var info = e.requestInfo()
    var body = info && info.body ? info.body : {}
    var bruto = body.userId
    userId = typeof bruto === 'string' ? bruto.trim() : ''
    if (userId === '') {
      throw new BadRequestError('Usuário não informado.')
    }

    // --- 4. Não permitir redefinir a própria senha ---
    if (userId === auth.id) {
      throw new BadRequestError('Você não pode redefinir a própria senha por aqui.')
    }

    // --- 5. Usuário alvo existe ---
    var alvo = null
    try {
      alvo = e.app.findRecordById('users', userId)
    } catch (_) {
      alvo = null
    }
    if (!alvo) {
      throw new NotFoundError('Usuário não encontrado.')
    }

    // --- 6. Status do alvo deve ser ativo ou inativo ---
    var statusAlvo = alvo.getString('status')
    if (statusAlvo === 'pendente') {
      throw new BadRequestError('Aprove o acesso antes de redefinir a senha.')
    }

    // --- Gera a senha temporária (12 caracteres) ---
    //
    // Fonte principal: $security.randomString (helper seguro do runtime).
    // Cada caractere do bruto é mapeado para o alfabeto sem ambíguos.
    // Fallback: Math.random sobre o mesmo alfabeto.
    var senhaTemporaria = ''
    try {
      var brutoAleatorio = $security.randomString(TAMANHO * 8)
      if (typeof brutoAleatorio === 'string' && brutoAleatorio.length >= TAMANHO) {
        for (var i = 0; senhaTemporaria.length < TAMANHO && i < brutoAleatorio.length; i++) {
          var code = brutoAleatorio.charCodeAt(i)
          if (!isNaN(code)) {
            senhaTemporaria += ALFABETO.charAt(code % ALFABETO.length)
          }
        }
      }
    } catch (_) {
      senhaTemporaria = ''
    }
    if (senhaTemporaria.length < TAMANHO) {
      senhaTemporaria = ''
      for (var j = senhaTemporaria.length; j < TAMANHO; j++) {
        senhaTemporaria += ALFABETO.charAt(Math.floor(Math.random() * ALFABETO.length))
      }
    }

    // --- Ação: nova senha temporária + mustChangePassword ---
    alvo.setPassword(senhaTemporaria)
    alvo.set('mustChangePassword', true)
    e.app.save(alvo)

    // A senha temporária existe apenas nesta resposta.
    return e.json(200, {
      userId: alvo.id,
      temporaryPassword: senhaTemporaria,
    })
  } catch (err) {
    // Erros de API (401/403/400/404) seguem com a mensagem original.
    if (err && typeof err.status === 'number') {
      throw err
    }
    // Erro inesperado: registra apenas o tipo do erro e o userId alvo.
    // A senha temporária NUNCA vai para o log.
    var tipo = err && err.name ? err.name : typeof err
    console.error('users.resetPassword: erro inesperado (' + tipo + ') userId=' + userId)
    throw new InternalServerError('Não foi possível redefinir a senha. Tente novamente.')
  }
})
