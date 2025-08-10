import { MongoClient, ServerApiVersion } from 'mongodb'

let client: MongoClient | null = null

export async function getMongoClient(uri: string) {
  if (client) return client
  client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    }
  })
  await client.connect()
  return client
}

export function getDb(dbName: string) {
  if (!client) throw new Error('Mongo client not initialized')
    return client.db(dbName)
}
