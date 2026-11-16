///
/// Hooks de servidor para a coleção "punches" (batidas de ponto).
/// Runtime: goja (PocketBase pb_hooks) — JavaScript puro, sem import/export,
/// sem setTimeout, sem pacotes nativos. Toda a lógica vive DENTRO do callback
/// da rota/hook (a JSVM executa callbacks em pools separados — declarações de
/// top-level não são visíveis dentro deles).
///

// ---------------------------------------------------------------------------
// Hook 1 — BEFORE CREATE (request-level, apenas criações vindas do cliente)
//
// Força userId e timestamp pelo servidor, calcula dateKey no fuso de
// America/Sao_Paulo (UTC-3, sem horário de verão) e limpa campos de edição.
// ---------------------------------------------------------------------------
onRecordCreateRequest((e) => {
  // Fuso America/Sao_Paulo = UTC - 3h (Brasil sem horário de verão).
  var OFFSET_MS = -3 * 60 * 60 * 1000

  // Tipos válidos de batida.
  var TIPOS_VALIDOS = {
    entrada: true,
    saida: true,
    pausa_cafe: true,
    ajuda_administrativa: true,
    pessoal: true,
    almoco: true,
    pausa_bh_plus: true,
  }

  try {
    var record = e.record

    // --- Autenticação ---
    var auth = e.requestInfo() && e.requestInfo().auth ? e.requestInfo().auth : null
    if (!auth || !auth.id || auth.id === '') {
      throw new UnauthorizedError('Faça login para registrar uma batida.')
    }

    // --- 1. Forçar userId para o usuário autenticado ---
    record.set('userId', auth.id)

    // --- 2. Forçar timestamp para o horário do servidor (segundos) ---
    var agora = new Date()
    var timestampMs = Math.floor(agora.getTime() / 1000) * 1000
    record.set('timestamp', new Date(timestampMs).toISOString())

    // --- 3. dateKey = dia da batida no fuso America/Sao_Paulo (yyyy-MM-dd) ---
    var local = new Date(timestampMs + OFFSET_MS)
    var ano = local.getUTCFullYear()
    var mes = ('0' + (local.getUTCMonth() + 1)).slice(-2)
    var dia = ('0' + local.getUTCDate()).slice(-2)
    record.set('dateKey', ano + '-' + mes + '-' + dia)

    // --- 4. Limpar campos de edição ---
    record.set('editedBy', null)
    record.set('editedAt', null)
    record.set('originalType', null)
    record.set('originalTimestamp', null)
    record.set('editReason', null)

    // --- 5. Validar type ---
    var tipo = record.getString('type')
    if (!tipo || !TIPOS_VALIDOS[tipo]) {
      throw new BadRequestError('Tipo de batida inválido.')
    }

    e.next()
  } catch (err) {
    console.error('punches.createRequest:', err)
    throw err
  }
}, 'punches')

// ---------------------------------------------------------------------------
// Hook 2 — BEFORE UPDATE (request-level: precisa do usuário autenticado)
//
// Apenas type, timestamp e editReason podem mudar. editReason é obrigatório
// (mín. 5 caracteres). Na primeira edição guarda originalType/originalTimestamp
// (nunca sobrescreve). Marca editedBy/editedAt e recalcula dateKey se o
// timestamp mudar. Comparações usam getString/getBool — nunca igualdade
// estrita entre objetos de data.
// ---------------------------------------------------------------------------
onRecordUpdateRequest((e) => {
  var OFFSET_MS = -3 * 60 * 60 * 1000

  try {
    var record = e.record
    var original = record.original()

    var info = e.requestInfo()
    var auth = info && info.auth ? info.auth : null
    if (!auth || !auth.id || auth.id === '') {
      throw new UnauthorizedError('Faça login para editar uma batida.')
    }

    // --- Só liderança ativa chega até aqui (a regra da coleção filtra), ---
    // --- mas reforçamos por segurança.                                   ---
    if (auth.getString('role') !== 'lideranca' || auth.getString('status') !== 'ativo') {
      throw new ForbiddenError('Você não tem permissão para editar batidas.')
    }

    // --- Campos permitidos: type, timestamp e editReason ---
    var info2 = e.requestInfo()
    var body = info2 && info2.body ? info2.body : {}
    for (var campo in body) {
      if (
        body.hasOwnProperty(campo) &&
        campo !== 'type' &&
        campo !== 'timestamp' &&
        campo !== 'editReason'
      ) {
        if (campo === 'userId') {
          throw new BadRequestError('Não é permitido alterar o dono da batida.')
        }
        throw new BadRequestError('Apenas type, timestamp e editReason podem ser alterados.')
      }
    }

    // --- editReason obrigatório (mínimo 5 caracteres) ---
    var motivo = record.getString('editReason')
    if (!motivo || motivo.length < 5) {
      throw new BadRequestError('Informe o motivo da alteração.')
    }

    // --- Primeira edição: guardar originalType / originalTimestamp ---
    var tipoOriginal = original.getString('originalType')
    if (!tipoOriginal || tipoOriginal === '') {
      record.set('originalType', original.getString('type'))
      record.set('originalTimestamp', original.getDateTime('timestamp'))
    }

    // --- editedBy / editedAt ---
    record.set('editedBy', auth.id)
    record.set('editedAt', new Date().toISOString())

    // --- dateKey: recalcula se o timestamp mudou ---
    // ATENÇÃO: types.DateTime no JSVM não possui getTime() — usar unix() (segundos).
    var timestampOriginal = original.getDateTime('timestamp')
    var timestampAtual = record.getDateTime('timestamp')
    var timestampOriginalMs = timestampOriginal ? timestampOriginal.unix() * 1000 : 0
    var timestampAtualMs = timestampAtual ? timestampAtual.unix() * 1000 : 0

    if (timestampAtualMs !== timestampOriginalMs) {
      var local = new Date(timestampAtualMs + OFFSET_MS)
      var ano = local.getUTCFullYear()
      var mes = ('0' + (local.getUTCMonth() + 1)).slice(-2)
      var dia = ('0' + local.getUTCDate()).slice(-2)
      record.set('dateKey', ano + '-' + mes + '-' + dia)
    }

    e.next()
  } catch (err) {
    console.error('punches.updateRequest:', err)
    throw err
  }
}, 'punches')
