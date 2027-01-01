import assert from 'node:assert/strict'
import test from 'node:test'
import { read, verify } from './verify.mjs'

const api = read('openapi')
const events = read('asyncapi')

test('reject a malformed room code in an otherwise valid REST response', async () => {
  await assert.rejects(verify(api.replace('ABCD-123', 'abcd-123'), events), /code.*pattern/)
})

test('reject a heartbeat exposing both private sequence positions', async () => {
  const invalid = events.replace('ROOM: 0, HOST: 0', 'ROOM: 0, HOST: 0, PLAYER: 0')
  await assert.rejects(verify(api, invalid), /Heartbeat/i)
})

test('reject an extra card in a terminal notification', async () => {
  const invalid = events.replace('payload: {reason:', 'card: {}\n            payload: {reason:')
  await assert.rejects(verify(api, invalid), /RoomClosed/i)
})
