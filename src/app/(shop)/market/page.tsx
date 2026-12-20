import { identity, local, rpc } from "@/lib/overlord";
import { redirect } from "next/navigation";
import Workspace from "./Workspace";
export const dynamic = "force-dynamic";
export default async function Market() {
  const u = await identity().catch(() => null);
  if (!u) redirect("/login?next=/market");
  const d = await rpc(u.uid, "dashboard");
  return (
    <Workspace
      data={d}
      role={u.role}
      demo={local}
      admin={u.admin}
      audit={u.admin ? await rpc(u.uid, "audit") : []}
    />
  );
}
