///
/// Cria as coleções "punches" (batidas de ponto) e "teams" (equipes).
/// Idempotente: cria a coleção apenas se ela ainda não existir.
/// Runtime: goja (PocketBase) — JavaScript puro, sem import/export.
///

migrate(
  (app) => {
    // -------------------------------------------------------------------------
    // punches (batidas de ponto)
    // -------------------------------------------------------------------------
    var punches = null
    try {
      punches = app.findCollectionByNameOrId('punches')
    } catch (_) {
      punches = null
    }

    if (!punches) {
      punches = new Collection({
        name: 'punches',
        type: 'base',
        listRule:
          "userId = @request.auth.id || (@request.auth.role = 'lideranca' && @request.auth.status = 'ativo')",
        viewRule:
          "userId = @request.auth.id || (@request.auth.role = 'lideranca' && @request.auth.status = 'ativo')",
        createRule: "@request.auth.role = 'usuario' && @request.auth.status = 'ativo'",
        updateRule: "@request.auth.role = 'lideranca' && @request.auth.status = 'ativo'",
        deleteRule: null,
        fields: [
          {
            name: 'userId',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'type',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: [
              'entrada',
              'saida',
              'pausa_cafe',
              'ajuda_administrativa',
              'pessoal',
              'almoco',
              'pausa_bh_plus',
            ],
          },
          { name: 'timestamp', type: 'date', required: true },
          { name: 'dateKey', type: 'text', required: true },
          {
            name: 'editedBy',
            type: 'relation',
            required: false,
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'editedAt', type: 'date', required: false },
          { name: 'originalType', type: 'text', required: false },
          { name: 'originalTimestamp', type: 'date', required: false },
          { name: 'editReason', type: 'text', required: false },
          { name: 'createdAt', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_punches_user_datekey ON punches (userId, dateKey)',
          'CREATE INDEX idx_punches_datekey ON punches (dateKey)',
          'CREATE INDEX idx_punches_timestamp ON punches (timestamp)',
        ],
      })
      app.save(punches)
    }

    // -------------------------------------------------------------------------
    // teams (equipes)
    // -------------------------------------------------------------------------
    var teams = null
    try {
      teams = app.findCollectionByNameOrId('teams')
    } catch (_) {
      teams = null
    }

    if (!teams) {
      teams = new Collection({
        name: 'teams',
        type: 'base',
        listRule: "@request.auth.role = 'lideranca' && @request.auth.status = 'ativo'",
        viewRule: "@request.auth.role = 'lideranca' && @request.auth.status = 'ativo'",
        createRule: "@request.auth.role = 'lideranca' && @request.auth.status = 'ativo'",
        updateRule:
          "leader = @request.auth.id && @request.auth.role = 'lideranca' && @request.auth.status = 'ativo'",
        deleteRule:
          "leader = @request.auth.id && @request.auth.role = 'lideranca' && @request.auth.status = 'ativo'",
        fields: [
          { name: 'name', type: 'text', required: true, min: 3 },
          {
            name: 'leader',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'members',
            type: 'relation',
            required: false,
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 999,
          },
          {
            name: 'status',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['rascunho', 'aprovada'],
          },
          { name: 'createdAt', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_teams_leader ON teams (leader)'],
      })
      app.save(teams)
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('teams'))
    } catch (_) {}

    try {
      app.delete(app.findCollectionByNameOrId('punches'))
    } catch (_) {}
  },
)
