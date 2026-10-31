import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseUrl = process.env.TODOMVC_METACODE_BASE_URL ?? "http://localhost:3000/api";

function textOf(result) {
  return (result.content ?? []).map((block) => ("text" in block ? block.text : "")).join("\n");
}

function parseJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return JSON.parse(text.slice(start, end + 1));
}

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [
    path.join(root, "dist/generated/api2ai/servers/todo-stdio-mcp-server.js"),
    "--base-url-env",
    "TODOMVC_METACODE_BASE_URL",
  ],
  cwd: root,
  env: { ...process.env, TODOMVC_METACODE_BASE_URL: baseUrl },
});

const client = new Client({ name: "todomvc-metacode-verify", version: "1.0.0" });
await client.connect(transport);

async function call(name, args) {
  const result = await client.callTool({ name, arguments: args });
  return { text: textOf(result), isError: result.isError === true };
}

function assertEmpty(result) {
  const body = parseJson(result.text);
  assert.equal(body.status, 200);
  assert.equal(body.kind, "empty");
  assert.equal(result.isError, false);
}

const created = await call("createCategory", { body: { categoryId: "work" } });
assertEmpty(created);
assert.deepEqual(parseJson((await call("getAllTodos", { categoryId: "work" })).text), { todoList: [] });

assertEmpty(await call("createTodo", { uuid: "todo-a", body: { description: "buy milk", categoryId: "work" } }));
assertEmpty(await call("createTodo", { uuid: "todo-b", body: { description: "buy bread", categoryId: "work" } }));
assert.deepEqual(parseJson((await call("getAllTodos", { categoryId: "work" })).text), {
  todoList: [
    { id: "todo-a", description: "buy milk", done: false },
    { id: "todo-b", description: "buy bread", done: false },
  ],
});

assertEmpty(await call("createTodo", { uuid: "def-1", body: { description: "inbox", categoryId: "defaultCategory" } }));
assert.deepEqual(parseJson((await call("getAllTodos", { categoryId: "defaultCategory" })).text), {
  todoList: [{ id: "def-1", description: "inbox", done: false }],
});

assertEmpty(await call("toggleTodo", { id: "todo-a" }));
assert.equal(parseJson((await call("getAllTodos", { categoryId: "work" })).text).todoList[0].done, true);
assertEmpty(await call("toggleTodo", { id: "todo-a" }));
assert.equal(parseJson((await call("getAllTodos", { categoryId: "work" })).text).todoList[0].done, false);

assertEmpty(await call("createCategory", { body: { categoryId: "mix" } }));
assertEmpty(await call("createTodo", { uuid: "m1", body: { description: "open", categoryId: "mix" } }));
assertEmpty(await call("createTodo", { uuid: "m2", body: { description: "done", categoryId: "mix" } }));
assertEmpty(await call("toggleTodo", { id: "m2" }));
assertEmpty(await call("toggleAll", { categoryId: "mix" }));
assert.deepEqual(parseJson((await call("getAllTodos", { categoryId: "mix" })).text).todoList, [
  { id: "m1", description: "open", done: true },
  { id: "m2", description: "done", done: true },
]);
assertEmpty(await call("toggleAll", { categoryId: "mix" }));
assert.deepEqual(
  parseJson((await call("getAllTodos", { categoryId: "mix" })).text).todoList.map((item) => item.done),
  [false, false],
);

assertEmpty(await call("updateTodo", { body: { id: "todo-a", description: "buy oat milk" } }));
assert.deepEqual(parseJson((await call("getAllTodos", { categoryId: "work" })).text).todoList[0], {
  id: "todo-a",
  description: "buy oat milk",
  done: false,
});

assertEmpty(await call("toggleTodo", { id: "todo-b" }));
assertEmpty(await call("clearDone", { categoryId: "work" }));
assert.deepEqual(parseJson((await call("getAllTodos", { categoryId: "work" })).text), {
  todoList: [{ id: "todo-a", description: "buy oat milk", done: false }],
});

assertEmpty(await call("deleteTodo", { id: "todo-a" }));
assert.deepEqual(parseJson((await call("getAllTodos", { categoryId: "work" })).text), { todoList: [] });

const missingTodo = await call("createTodo", { body: { description: "orphan", categoryId: "missing" } });
assert.equal(missingTodo.isError, true);
assert.match(missingTodo.text, /HTTP 400/);
assert.match(missingTodo.text, /category missing does not exist\./);

const missingToggle = await call("toggleTodo", { id: "no-such" });
assert.equal(missingToggle.isError, true);
assert.match(missingToggle.text, /todo with id no-such does not exist\./);

const missingAll = await call("toggleAll", { categoryId: "missing" });
assert.equal(missingAll.isError, true);
assert.match(missingAll.text, /category missing does not exist\./);

const missingClear = await call("clearDone", { categoryId: "missing" });
assert.equal(missingClear.isError, true);
assert.match(missingClear.text, /category missing does not exist\./);

assert.deepEqual(parseJson((await call("getAllTodos", { categoryId: "missing" })).text), { todoList: null });

assertEmpty(await call("updateTodo", { body: { id: "no-such", description: "gone" } }));
assertEmpty(await call("deleteTodo", { id: "no-such" }));

const duplicate = await call("createCategory", { body: { categoryId: "work" } });
assert.equal(duplicate.isError, true);
assert.match(duplicate.text, /HTTP 500/);
assert.match(duplicate.text, /UNIQUE constraint failed: category\.categoryid/);

await client.close();
console.log("specs verified against the metacode API");
