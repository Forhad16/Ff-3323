import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Crown, Ban, Shield, Users } from "lucide-react";

export default function AdminUsersPage() {
  const qc = useQueryClient();

  const usersQuery = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => (await api.users.$get()).json(),
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: { plan?: string; role?: string; isBanned?: boolean };
    }) =>
      (
        await api.users[":id"].$patch({
          param: { id },
          json: data,
        })
      ).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const users = usersQuery.data?.users ?? [];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Manage user accounts and plans
          </p>
        </div>
        <div
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm"
          style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
        >
          <Users size={14} color="var(--neon-cyan)" />
          <span style={{ color: "var(--text-secondary)" }}>
            {users.length} total users
          </span>
        </div>
      </div>

      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
      >
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              {["User", "Email", "Plan", "Role", "Data Used", "Status", "Joined", "Actions"].map((h) => (
                <th
                  key={h}
                  className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {usersQuery.isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-5 py-4">
                        <div className="h-4 rounded" style={{ background: "var(--bg-tertiary)", width: "70%" }} />
                      </td>
                    ))}
                  </tr>
                ))
              : users.map(({ user: u, profile }) => (
                  <tr
                    key={u.id}
                    style={{ borderBottom: "1px solid var(--border)" }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLElement).style.background = "var(--bg-tertiary)")
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLElement).style.background = "transparent")
                    }
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold"
                          style={{
                            background: "linear-gradient(135deg, #00E5FF22, #2979FF22)",
                            border: "1px solid #00E5FF22",
                            color: "var(--neon-cyan)",
                          }}
                        >
                          {u.name?.charAt(0).toUpperCase() ?? "?"}
                        </div>
                        <span className="font-medium">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4" style={{ color: "var(--text-secondary)" }}>
                      {u.email}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={profile?.plan ?? "free"}
                        onChange={(e) =>
                          updateMutation.mutate({ id: u.id, data: { plan: e.target.value } })
                        }
                        className="px-2 py-1 rounded-lg text-xs outline-none cursor-pointer"
                        style={{
                          background:
                            profile?.plan === "premium" ? "#FF6D0020" : "var(--bg-primary)",
                          border: `1px solid ${profile?.plan === "premium" ? "#FF6D0044" : "var(--border)"}`,
                          color:
                            profile?.plan === "premium"
                              ? "var(--neon-orange)"
                              : "var(--text-secondary)",
                        }}
                      >
                        <option value="free">Free</option>
                        <option value="premium">Premium</option>
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={profile?.role ?? "user"}
                        onChange={(e) =>
                          updateMutation.mutate({ id: u.id, data: { role: e.target.value } })
                        }
                        className="px-2 py-1 rounded-lg text-xs outline-none cursor-pointer"
                        style={{
                          background:
                            profile?.role === "admin" ? "#2979FF20" : "var(--bg-primary)",
                          border: `1px solid ${profile?.role === "admin" ? "#2979FF44" : "var(--border)"}`,
                          color:
                            profile?.role === "admin"
                              ? "var(--neon-blue)"
                              : "var(--text-secondary)",
                        }}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td
                      className="px-5 py-4 text-xs"
                      style={{ fontFamily: "JetBrains Mono, monospace", color: "var(--text-secondary)" }}
                    >
                      {profile ? `${((profile.dataUsed || 0) / 1073741824).toFixed(2)} GB` : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className="px-2 py-1 rounded text-xs"
                        style={{
                          background: profile?.isBanned ? "#FF174420" : "#00E67620",
                          border: `1px solid ${profile?.isBanned ? "#FF174444" : "#00E67644"}`,
                          color: profile?.isBanned ? "var(--neon-red)" : "var(--neon-green)",
                        }}
                      >
                        {profile?.isBanned ? "Banned" : "Active"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs" style={{ color: "var(--text-secondary)" }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() =>
                          updateMutation.mutate({
                            id: u.id,
                            data: { isBanned: !profile?.isBanned },
                          })
                        }
                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}
                        title={profile?.isBanned ? "Unban" : "Ban"}
                      >
                        <Ban
                          size={12}
                          color={profile?.isBanned ? "var(--neon-green)" : "var(--neon-red)"}
                        />
                      </button>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
