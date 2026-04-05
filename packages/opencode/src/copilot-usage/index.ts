import path from "path"
import { Global } from "@/global"
import { Filesystem } from "@/util/filesystem"

const file = path.join(Global.Path.state, "copilot-usage.json")

type Entry = {
  count: number
  month: string
}

type Store = Record<string, Entry>

function month() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

async function load(): Promise<Store> {
  return Filesystem.readJson<Store>(file).catch(() => ({}))
}

async function save(store: Store) {
  return Filesystem.writeJson(file, store)
}

export namespace CopilotUsage {
  export function isCopilot(providerID: string) {
    return providerID === "github-copilot" || providerID.startsWith("github-copilot:")
  }

  export function cost(modelID: string) {
    return modelID.includes("opus") ? 3 : 1
  }

  export async function get(providerID: string): Promise<Entry> {
    const store = await load()
    const entry = store[providerID]
    if (!entry || entry.month !== month()) return { count: 0, month: month() }
    return entry
  }

  export async function all(): Promise<Store> {
    const cur = month()
    const store = await load()
    const result: Store = {}
    for (const [key, entry] of Object.entries(store)) {
      if (entry.month === cur) result[key] = entry
    }
    return result
  }

  export async function increment(providerID: string, amount: number) {
    const store = await load()
    const cur = month()
    const entry = store[providerID]
    if (!entry || entry.month !== cur) {
      store[providerID] = { count: amount, month: cur }
    } else {
      entry.count += amount
    }
    await save(store)
    return store[providerID]!
  }
}
