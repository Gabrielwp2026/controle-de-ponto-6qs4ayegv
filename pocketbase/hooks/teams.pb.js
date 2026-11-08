///
/// Hooks de servidor para a coleção "teams" (equipes).
/// Runtime: goja (PocketBase pb_hooks) — JavaScript puro, sem import/export,
/// sem setTimeout, sem pacotes nativos. Toda a lógica vive DENTRO do callback
/// do hook (a JSVM executa callbacks em pools separados).
///

// ---------------------------------------------------------------------------
// Hook 3 — BEFORE CREATE (request-level)
//
// Força leader = usuário autenticado e status = rascunho, ignorando qualquer
// valor do cliente. Rejeita membros que não sejam usuários com papel
// "usuario" e status "ativo".
// ---------------------------------------------------------------------------
onRecordCreateRequest((e) => {
  try {
    var record = e.record

    // --- Autenticação ---
    var info = e.requestInfo()
    var auth = info && info.auth ? info.auth : null
    if (!auth || !auth.id || auth.id === '') {
      throw new UnauthorizedError('Faça login para criar uma equipe.')
    }

    // --- Forçar leader e status ---
    record.set('leader', auth.id)
    record.set('status', 'rascunho')

    // --- Validar membros: apenas usuarios ativos ---
    var members = record.getStringSlice('members') || []
    if (members.length > 0) {
      for (var i = 0; i < members.length; i++) {
        var membro = null
        try {
          membro = e.app.findRecordById('users', members[i])
        } catch (_) {
          membro = null
        }
        if (
          !membro ||
          membro.getString('role') !== 'usuario' ||
          membro.getString('status') !== 'ativo'
        ) {
          throw new BadRequestError('A equipe só pode ter agentes ativos.')
        }
      }
    }

    e.next()
  } catch (err) {
    console.error('teams.createRequest:', err)
    throw err
  }
}, 'teams')

// ---------------------------------------------------------------------------
// Hook 4 — BEFORE UPDATE (request-level)
//
// Não permite trocar o líder. Rejeita membros que não sejam usuários com
// papel "usuario" e status "ativo".
// ---------------------------------------------------------------------------
onRecordUpdateRequest((e) => {
  try {
    var record = e.record
    var original = record.original()

    var info = e.requestInfo()
    var auth = info && info.auth ? info.auth : null
    if (!auth || !auth.id || auth.id === '') {
      throw new UnauthorizedError('Faça login para editar uma equipe.')
    }

    // --- Não permitir trocar o líder ---
    var leaderOriginal = original.getString('leader')
    var leaderAtual = record.getString('leader')
    if (leaderOriginal !== leaderAtual) {
      throw new BadRequestError('Não é permitido trocar o líder da equipe.')
    }

    // --- Validar membros: apenas usuarios ativos ---
    var members = record.getStringSlice('members') || []
    if (members.length > 0) {
      for (var i = 0; i < members.length; i++) {
        var membro = null
        try {
          membro = e.app.findRecordById('users', members[i])
        } catch (_) {
          membro = null
        }
        if (
          !membro ||
          membro.getString('role') !== 'usuario' ||
          membro.getString('status') !== 'ativo'
        ) {
          throw new BadRequestError('A equipe só pode ter agentes ativos.')
        }
      }
    }

    e.next()
  } catch (err) {
    console.error('teams.updateRequest:', err)
    throw err
  }
}, 'teams')
