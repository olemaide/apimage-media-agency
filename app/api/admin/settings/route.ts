import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/appwrite-server"
import { getSettings, saveSettings } from "@/lib/settings-server"
import type { AppSettings } from "@/lib/settings-types"

const errorResponse = (err: unknown) => {
  const message = err instanceof Error ? err.message : "Server error"
  const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
  return NextResponse.json({ error: message }, { status })
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const settings = await getSettings()
    return NextResponse.json({ settings })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdmin(request)
    const patch = (await request.json()) as Partial<AppSettings>
    if (!patch || typeof patch !== "object") {
      return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 })
    }
    const settings = await saveSettings(patch)
    return NextResponse.json({ settings })
  } catch (err) {
    return errorResponse(err)
  }
}
