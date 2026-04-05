import type { AssistantMessage } from "@opencode-ai/sdk/v2"
import type { TuiPlugin, TuiPluginApi, TuiPluginModule } from "@opencode-ai/plugin/tui"
import { createMemo, createResource, Show } from "solid-js"
import { CopilotUsage } from "@/copilot-usage"

const id = "internal:sidebar-context"

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

export function usageKey(id: string | null, len: number) {
  if (!id) return null
  return { id, len }
}

function View(props: { api: TuiPluginApi; session_id: string }) {
  const theme = () => props.api.theme.current
  const msg = createMemo(() => props.api.state.session.messages(props.session_id))
  const cost = createMemo(() => msg().reduce((sum, item) => sum + (item.role === "assistant" ? item.cost : 0), 0))

  const state = createMemo(() => {
    const last = msg().findLast((item): item is AssistantMessage => item.role === "assistant" && item.tokens.output > 0)
    if (!last) {
      return {
        tokens: 0,
        percent: null,
      }
    }

    const tokens =
      last.tokens.input + last.tokens.output + last.tokens.reasoning + last.tokens.cache.read + last.tokens.cache.write
    const model = props.api.state.provider.find((item) => item.id === last.providerID)?.models[last.modelID]
    return {
      tokens,
      percent: model?.limit.context ? Math.round((tokens / model.limit.context) * 100) : null,
    }
  })

  // Re-read copilot usage whenever message list changes (new prompt = new message)
  const copilot = createMemo(() => {
    const providers = props.api.state.provider.filter(
      (p) => p.id === "github-copilot" || p.id.startsWith("github-copilot:"),
    )
    if (!providers.length) return null
    // Find the provider used by the last assistant message, or fall back to first
    const last = msg().findLast((m) => m.role === "assistant")
    const active = last && CopilotUsage.isCopilot(last.providerID) ? last.providerID : providers[0].id
    return active
  })

  const [usage] = createResource(
    () => usageKey(copilot(), msg().length),
    async (key) => {
      if (!key) return null
      return CopilotUsage.get(key.id)
    },
  )

  return (
    <box>
      <text fg={theme().text}>
        <b>Context</b>
      </text>
      <text fg={theme().textMuted}>{state().tokens.toLocaleString()} tokens</text>
      <text fg={theme().textMuted}>{state().percent ?? 0}% used</text>
      <text fg={theme().textMuted}>{money.format(cost())} spent</text>
      <Show when={usage() && copilot()}>
        <text fg={theme().textMuted}>{usage()!.count}/300 premium requests</text>
      </Show>
    </box>
  )
}

const tui: TuiPlugin = async (api) => {
  api.slots.register({
    order: 100,
    slots: {
      sidebar_content(_ctx, props) {
        return <View api={api} session_id={props.session_id} />
      },
    },
  })
}

const plugin: TuiPluginModule & { id: string } = {
  id,
  tui,
}

export default plugin
