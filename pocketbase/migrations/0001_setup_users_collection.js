migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('users')

    // --- name: texto obrigatório, mínimo 3 caracteres ---
    let nameField = null
    try {
      nameField = col.fields.getByName('name')
    } catch (_) {
      nameField = null
    }
    if (!nameField) {
      nameField = new TextField({ name: 'name', required: true, min: 3, max: 200 })
      col.fields.add(nameField)
    } else {
      nameField.required = true
      nameField.min = 3
      nameField.max = 200
    }

    // --- role: select obrigatório, default "usuario" ---
    let roleField = null
    try {
      roleField = col.fields.getByName('role')
    } catch (_) {
      roleField = null
    }
    if (!roleField) {
      roleField = new SelectField({
        name: 'role',
        required: true,
        values: ['usuario', 'lideranca'],
        maxSelect: 1,
      })
      col.fields.add(roleField)
    } else {
      roleField.required = true
      roleField.values = ['usuario', 'lideranca']
      roleField.maxSelect = 1
    }

    // --- status: select obrigatório, default "pendente" ---
    let statusField = null
    try {
      statusField = col.fields.getByName('status')
    } catch (_) {
      statusField = null
    }
    if (!statusField) {
      statusField = new SelectField({
        name: 'status',
        required: true,
        values: ['pendente', 'ativo', 'inativo'],
        maxSelect: 1,
      })
      col.fields.add(statusField)
    } else {
      statusField.required = true
      statusField.values = ['pendente', 'ativo', 'inativo']
      statusField.maxSelect = 1
    }

    // --- createdAt: autodate on create ---
    let createdAtField = null
    try {
      createdAtField = col.fields.getByName('createdAt')
    } catch (_) {
      createdAtField = null
    }
    if (!createdAtField) {
      createdAtField = new AutodateField({ name: 'createdAt', onCreate: true, onUpdate: false })
      col.fields.add(createdAtField)
    } else {
      createdAtField.onCreate = true
      createdAtField.onUpdate = false
    }

    // --- Regras de acesso (default deny) ---
    const selfOrLideranca =
      "id = @request.auth.id || (@request.auth.role = 'lideranca' && @request.auth.status = 'ativo')"
    col.listRule = selfOrLideranca
    col.viewRule = selfOrLideranca
    col.createRule = ''
    col.updateRule = selfOrLideranca
    col.deleteRule = "@request.auth.role = 'lideranca' && @request.auth.status = 'ativo'"

    app.save(col)
    console.log('0001_setup_users_collection: coleção users configurada')
  },
  (app) => {
    const col = app.findCollectionByNameOrId('users')

    // Remover campos adicionados
    const toRemove = ['createdAt', 'status', 'role']
    for (const fieldName of toRemove) {
      try {
        const f = col.fields.getByName(fieldName)
        if (f) {
          col.fields.removeByName(fieldName)
        }
      } catch (_) {
        // campo não existe, nada a remover
      }
    }

    // Restaurar name como opcional
    try {
      const nameField = col.fields.getByName('name')
      if (nameField) {
        nameField.required = false
        nameField.min = 0
        nameField.max = 0
      }
    } catch (_) {
      // campo não existe, nada a fazer
    }

    // Restaurar regras originais
    col.listRule = 'id = @request.auth.id'
    col.viewRule = 'id = @request.auth.id'
    col.createRule = ''
    col.updateRule = 'id = @request.auth.id'
    col.deleteRule = 'id = @request.auth.id'

    app.save(col)
    console.log('0001_setup_users_collection: revertido')
  },
)
