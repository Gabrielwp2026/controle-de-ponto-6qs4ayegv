///
/// Hooks de servidor para a coleção "users" do Controle de Ponto.
/// Runtime: goja (PocketBase pb_hooks) — sem import/export, sem setTimeout.
///

// ---------------------------------------------------------------------------
// Hook 1 — CREATE (request-level, apenas criações vindas do cliente)
// ---------------------------------------------------------------------------
onRecordCreateRequest((e) => {
  try {
    // Detectar se a requisição foi autenticada como superusuário do painel
    var isSuperuser = false
    if (typeof e.hasSuperuserAuth === 'function') {
      isSuperuser = !!e.hasSuperuserAuth()
    } else {
      var reqAuth = e.requestInfo && e.requestInfo() ? e.requestInfo().auth : null
      if (reqAuth && typeof reqAuth.collection === 'function' && reqAuth.collection()) {
        isSuperuser = reqAuth.collection().name === '_superusers'
      }
    }

    if (isSuperuser) {
      e.next()
      return
    }

    var record = e.record

    // Armazenar o e-mail em minúsculas
    var email = record.email() || ''
    email = email.toLowerCase()
    record.setEmail(email)

    // Validar formato corporativo: nome.sobrenome@wepink.com.br
    var emailRe = /^[a-z]+\.[a-z]+@wepink\.com\.br$/
    if (!emailRe.test(email)) {
      throw new BadRequestError(
        'Use seu e-mail corporativo no formato nome.sobrenome@wepink.com.br',
      )
    }

    // Forçar role e status, ignorando qualquer valor enviado pelo cliente
    record.set('role', 'usuario')
    record.set('status', 'pendente')

    e.next()
  } catch (err) {
    console.error('users.createRequest:', err)
    throw err
  }
}, 'users')

// ---------------------------------------------------------------------------
// Hook 2 — AUTH (roda no login)
// ---------------------------------------------------------------------------
onRecordAuthRequest((e) => {
  try {
    var status = e.record.getString('status')

    if (status === 'pendente') {
      throw new BadRequestError('Seu acesso ainda está aguardando aprovação da liderança.')
    }

    if (status === 'inativo') {
      throw new BadRequestError('Seu acesso está desativado. Fale com a liderança.')
    }

    // apenas status "ativo" segue
    e.next()
  } catch (err) {
    console.error('users.authRequest:', err)
    throw err
  }
}, 'users')

// ---------------------------------------------------------------------------
// Hook 3 — UPDATE (request-level)
// ---------------------------------------------------------------------------
onRecordUpdateRequest((e) => {
  try {
    // Detectar se a requisição foi autenticada como superusuário do painel
    var isSuperuser = false
    if (typeof e.hasSuperuserAuth === 'function') {
      isSuperuser = !!e.hasSuperuserAuth()
    } else {
      var reqAuth = e.requestInfo && e.requestInfo() ? e.requestInfo().auth : null
      if (reqAuth && typeof reqAuth.collection === 'function' && reqAuth.collection()) {
        isSuperuser = reqAuth.collection().name === '_superusers'
      }
    }

    if (isSuperuser) {
      e.next()
      return
    }

    var record = e.record
    var info = e.requestInfo()
    var auth = info ? info.auth : null

    // Usuário autenticado é liderança?
    var isLideranca = false
    if (auth && auth.collection().name === 'users') {
      isLideranca = auth.getString('role') === 'lideranca'
    }

    // Campos cuja alteração é restrita à liderança
    var protectedFields = ['role', 'status', 'email']
    for (var i = 0; i < protectedFields.length; i++) {
      var field = protectedFields[i]

      var original
      var current
      if (field === 'email') {
        original = record.original().email() || ''
        current = record.email() || ''
      } else {
        original = record.original().getString(field)
        current = record.getString(field)
      }

      if (original !== current && !isLideranca) {
        throw new BadRequestError('Você não tem permissão para alterar este dado.')
      }
    }

    e.next()
  } catch (err) {
    console.error('users.updateRequest:', err)
    throw err
  }
}, 'users')
