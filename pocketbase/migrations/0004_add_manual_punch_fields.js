///
/// Adiciona os campos de batida manual na coleção "punches":
/// - isManual: Bool, default false (registros existentes permanecem false)
/// - manualBy: Relation para users (_pb_users_auth_), única (maxSelect: 1), opcional, sem cascade delete
/// - manualReason: Text, opcional, máximo 200 caracteres
///
/// Idempotente: só adiciona se os campos ainda não existirem.
/// Runtime: goja (PocketBase) — JavaScript puro, sem import/export.
///

migrate(
  (app) => {
    var punches = null
    try {
      punches = app.findCollectionByNameOrId('punches')
    } catch (_) {
      punches = null
    }

    if (!punches) {
      return
    }

    var usersCollectionId = '_pb_users_auth_'
    try {
      var usersCol = app.findCollectionByNameOrId('users')
      if (usersCol && usersCol.id) {
        usersCollectionId = usersCol.id
      }
    } catch (_) {}

    var changed = false

    // 1. isManual: Bool, default false
    if (!punches.fields.getByName('isManual')) {
      punches.fields.add(
        new BoolField({
          name: 'isManual',
          required: false,
        }),
      )
      changed = true
    }

    // 2. manualBy: Relation para users, maxSelect 1, opcional, sem cascadeDelete
    if (!punches.fields.getByName('manualBy')) {
      punches.fields.add(
        new RelationField({
          name: 'manualBy',
          required: false,
          collectionId: usersCollectionId,
          cascadeDelete: false,
          maxSelect: 1,
        }),
      )
      changed = true
    }

    // 3. manualReason: Text, opcional, máximo 200 caracteres
    if (!punches.fields.getByName('manualReason')) {
      punches.fields.add(
        new TextField({
          name: 'manualReason',
          required: false,
          max: 200,
        }),
      )
      changed = true
    }

    if (changed) {
      app.save(punches)
    }
  },
  (app) => {
    var punches = null
    try {
      punches = app.findCollectionByNameOrId('punches')
    } catch (_) {
      punches = null
    }

    if (!punches) {
      return
    }

    var changed = false

    if (punches.fields.getByName('manualReason')) {
      punches.fields.removeByName('manualReason')
      changed = true
    }
    if (punches.fields.getByName('manualBy')) {
      punches.fields.removeByName('manualBy')
      changed = true
    }
    if (punches.fields.getByName('isManual')) {
      punches.fields.removeByName('isManual')
      changed = true
    }

    if (changed) {
      app.save(punches)
    }
  },
)
