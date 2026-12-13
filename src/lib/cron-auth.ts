import { NextResponse } from "next/server";

export function authorizeCronRequest(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 500 },
    );
  }

  const authorization = request.headers.get("authorization") ?? "";
  const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  const supplied = request.headers.get("x-cron-secret") ?? bearer;
  if (supplied !== secret) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  return null;
}
