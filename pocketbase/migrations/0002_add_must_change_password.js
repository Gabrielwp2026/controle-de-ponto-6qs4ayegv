///
/// 0002 — Adiciona o campo Bool `mustChangePassword` (padrão false) à coleção
/// "users". Registros existentes permanecem false. Idempotente: se o campo já
/// existir, a migração é um no-op (apenas confirma a configuração).
///

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('users')

    let field = null
    try {
      field = col.fields.getByName('mustChangePassword')
    } catch (_) {
      field = null
    }

    if (!field) {
      // Bool NUNCA pode ser required: "false" é o valor vazio no PocketBase.
      col.fields.add(new BoolField({ name: 'mustChangePassword' }))
      app.save(col)
      console.log('0002_add_must_change_password: campo mustChangePassword adicionado')
      return
    }

    console.log('0002_add_must_change_password: campo já existe — nada a fazer')
  },
  (app) => {
    const col = app.findCollectionByNameOrId('users')
    try {
      const f = col.fields.getByName('mustChangePassword')
      if (f) {
        col.fields.removeByName('mustChangePassword')
        app.save(col)
      }
    } catch (_) {
      // campo não existe — nada a remover
    }
    console.log('0002_add_must_change_password: revertido')
  },
)
