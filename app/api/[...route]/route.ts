// All API routes are served by this one function, so on Vercel they share one instance's memory
// when no database is configured. Each handler lives in lib/api/<name>.ts.
import { NextRequest, NextResponse } from "next/server";
import * as admin from "@/lib/api/admin";
import * as chat from "@/lib/api/chat";
import * as demo from "@/lib/api/demo";
import * as pay from "@/lib/api/pay";
import * as phones from "@/lib/api/phones";
import * as testLog from "@/lib/api/test-log";
import * as whatsapp from "@/lib/api/whatsapp";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Handler = (req: NextRequest) => Promise<Response> | Response;
type Mod = { GET?: Handler; POST?: Handler };
const ROUTES: Record<string, Mod> = { admin, chat, demo, pay, phones, "test-log": testLog, whatsapp } as Record<string, Mod>;

type Ctx = { params: Promise<{ route: string[] }> };
async function dispatch(method: "GET" | "POST", req: NextRequest, ctx: Ctx) {
  const { route } = await ctx.params;
  const h = route.length === 1 ? ROUTES[route[0]]?.[method] : undefined;
  return h ? h(req) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
export const GET = (req: NextRequest, ctx: Ctx) => dispatch("GET", req, ctx);
export const POST = (req: NextRequest, ctx: Ctx) => dispatch("POST", req, ctx);
