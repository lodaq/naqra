import { afterEach, beforeEach, expect, it, vi } from "@/test/bun-test"
import { executeShortcut } from "./shortcutExecution"

// No vi.mock here: Bun registers module mocks process-wide at load time, which leaks into other test files.
const set = vi.fn(async () => {})
const executeScript = vi.fn(async () => [{ frameId: 0 }])
beforeEach(() => {
  vi.stubGlobal("chrome", {
    storage: { local: {
      get: vi.fn(async () => ({ volumeBoost: 1995, installedFeatures: ["playback", "volume"] })),
      set,
    } },
    tabs: { get: vi.fn(), query: async () => [{ id: 7 }], remove: vi.fn() },
    scripting: { executeScript },
  })
})
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks() })

it("dispatches existing playback contracts and clamps boosted volume", async () => {
  await executeShortcut("action0", 7)
  expect(set).toHaveBeenCalledWith({ speed: "1.1" })
  expect(executeScript).toHaveBeenCalled()
  await executeShortcut("action5", 7)
  expect(set).toHaveBeenLastCalledWith({ volumeBoost: 2000 })
})
it("rejects unknown and unassigned actions", async () => {
  await expect(executeShortcut("bad", 7)).rejects.toThrow("Unknown shortcut")
  await expect(executeShortcut("action2", 7)).rejects.toThrow("Shortcut is not assigned")
  expect(set).not.toHaveBeenCalled()
  expect(executeScript).not.toHaveBeenCalled()
})
