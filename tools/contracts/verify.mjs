import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import SwaggerParser from '@apidevtools/swagger-parser'
import { Parser } from '@asyncapi/parser'
import Ajv from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import { parse } from 'yaml'

const root = new URL('../../specs/001-room-management/contracts/', import.meta.url)
export const read = name => readFileSync(new URL(name + '.yaml', root), 'utf8')

export async function verify(rest, events) {
  const { document, diagnostics } = await new Parser().parse(events)
  const errors = diagnostics.filter(d => d.severity === 0)
  assert(document && !errors.length, JSON.stringify(errors))
  const api = await SwaggerParser.validate(parse(rest), {resolve: {external: false}})
  const messages = parse(events).components.messages
  const ajv = new Ajv({strict: false})
  addFormats(ajv)
  let count = 0
  function check(schema, value, label) {
    if (!ajv.validate(schema, value)) throw Error(label + ': ' + ajv.errorsText())
    count++
  }
  function visit(node, path) {
    if (!node || typeof node !== 'object') return
    if (node.schema) {
      if ('example' in node) check(node.schema, node.example, path)
      for (const [name, example] of Object.entries(node.examples ?? {})) {
        check(node.schema, example.value, path + '/' + name)
      }
    }
    for (const [key, child] of Object.entries(node)) visit(child, path + '/' + key)
  }
  visit(api.paths, 'REST')
  for (const [name, message] of Object.entries(messages)) {
    assert(message.examples?.length, 'Missing example for ' + name)
    for (const example of message.examples) check(message.payload, example.payload, name)
  }
  const closure = api.components.schemas.ClosureProblem.allOf[1].properties
  const event = messages.RoomClosed.payload.properties.payload.properties
  for (const key of ['reason', 'outcome']) {
    assert.deepEqual([...closure[key].enum].sort(), [...event[key].enum].sort(), key)
  }
  return count
}

if (import.meta.main) {
  const count = await verify(read('openapi'), read('asyncapi'))
  console.log('Contracts agree. Validated ' + count + ' example occurrences.')
}
