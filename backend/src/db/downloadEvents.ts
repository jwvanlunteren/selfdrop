import type { Request } from "express";
import db from "./index.js";

export interface IDownloadEvent {
  id: number;
  share_uuid: string;
  kind: string;
  file_path: string | null;
  ip: string | null;
  user_agent: string | null;
  created_at: string;
}

export function recordDownload(
  req: Request,
  shareUuid: string,
  kind: "file" | "zip",
  filePath: string | null,
) {
  try {
    db.prepare(
      `INSERT INTO download_events (share_uuid, kind, file_path, ip, user_agent)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(
      shareUuid,
      kind,
      filePath,
      req.ip || null,
      (req.headers["user-agent"] as string) || null,
    );
  } catch (err) {
    console.error("[download-events] failed to record:", err);
  }
}

export function listDownloadEvents(
  shareUuid: string,
  limit = 100,
): IDownloadEvent[] {
  return db
    .prepare(
      `SELECT id, share_uuid, kind, file_path, ip, user_agent, created_at
       FROM download_events
       WHERE share_uuid = ?
       ORDER BY id DESC
       LIMIT ?`,
    )
    .all(shareUuid, limit) as IDownloadEvent[];
}
