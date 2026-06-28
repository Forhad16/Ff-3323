import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Plus, Pencil, Trash2, Server, X, Check } from "lucide-react";

type Server = {
  id: number;
  name: string;
  country: string;
  city: string;
  countryCode: string;
  ip: string;
  protocol: string;
  load: number;
  isPremium: boolean | number;
  isActive: boolean | number;
  lat: number;
  lng: number;
  ping: number;
};

const defaultForm = {
  name: "",
  country: "",
  city: "",
  countryCode: "",
  ip: "",
  protocol: "openvpn",
  load: 0,
  isPremium: false,
  isActive: true,
  lat: 0,
  lng: 0,
  ping: 30,
};

export default function AdminServersPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editServer, setEditServer] = useState<Server | null>(null);
  const [form, setForm] = useState(defaultForm);

  const serversQuery = useQuery({
    queryKey: ["servers"],
    queryFn: async () => (await api.servers.$get()).json(),
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof defaultForm) =>
      (await api.servers.$post({ json: data })).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["servers"] });
      setShowModal(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof defaultForm }) =>
      (await api.servers[":id"].$put({ param: { id: String(id) }, json: data })).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["servers"] });
      setShowModal(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) =>
      (await api.servers[":id"].$delete({ param: { id: String(id) } })).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["servers"] }),
  });

  const openCreate = () => {
    setEditServer(null);
    setForm(defaultForm);
    setShowModal(true);
  };

  const openEdit = (sv: Server) => {
    setEditServer(sv);
    setForm({
      name: sv.name,
      country: sv.country,
      city: sv.city,
      countryCode: sv.countryCode,
      ip: sv.ip,
      protocol: sv.protocol,
      load: sv.load,
      isPremium: !!sv.isPremium,
      isActive: !!sv.isActive,
      lat: sv.lat,
      lng: sv.lng,
      ping: sv.ping,
    });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editServer) {
      updateMutation.mutate({ id: editServer.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const servers = serversQuery.data?.servers ?? [];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Servers</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Manage VPN server nodes
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
          style={{
            background: "linear-gradient(135deg, #00E5FF, #2979FF)",
            color: "#080D1A",
          }}
        >
          <Plus size={16} />
          Add Server
        </button>
      </div>

      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
      >
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              {["Name", "Location", "IP", "Protocol", "Load", "Ping", "Plan", "Status", "Actions"].map((h) => (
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
            {serversQuery.isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-5 py-4">
                        <div className="h-4 rounded" style={{ background: "var(--bg-tertiary)", width: "70%" }} />
                      </td>
                    ))}
                  </tr>
                ))
              : servers.map((sv) => (
                  <tr
                    key={sv.id}
                    style={{ borderBottom: "1px solid var(--border)" }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--bg-tertiary)")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
                  >
                    <td className="px-5 py-4 font-medium">{sv.name}</td>
                    <td className="px-5 py-4" style={{ color: "var(--text-secondary)" }}>
                      {sv.city}, {sv.countryCode}
                    </td>
                    <td
                      className="px-5 py-4 text-xs"
                      style={{ fontFamily: "JetBrains Mono, monospace", color: "var(--text-secondary)" }}
                    >
                      {sv.ip}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className="px-2 py-1 rounded text-xs uppercase"
                        style={{
                          background: "var(--bg-primary)",
                          border: "1px solid var(--border)",
                          color: "var(--neon-cyan)",
                        }}
                      >
                        {sv.protocol}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className="text-xs"
                        style={{
                          color:
                            sv.load > 80
                              ? "var(--neon-red)"
                              : sv.load > 50
                              ? "var(--neon-orange)"
                              : "var(--neon-green)",
                          fontFamily: "monospace",
                        }}
                      >
                        {sv.load}%
                      </span>
                    </td>
                    <td
                      className="px-5 py-4 text-xs"
                      style={{
                        fontFamily: "JetBrains Mono, monospace",
                        color: sv.ping < 50 ? "var(--neon-green)" : sv.ping < 100 ? "var(--neon-orange)" : "var(--neon-red)",
                      }}
                    >
                      {sv.ping}ms
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className="px-2 py-1 rounded text-xs"
                        style={{
                          background: sv.isPremium ? "#FF6D0020" : "#00E67620",
                          border: `1px solid ${sv.isPremium ? "#FF6D0044" : "#00E67644"}`,
                          color: sv.isPremium ? "var(--neon-orange)" : "var(--neon-green)",
                        }}
                      >
                        {sv.isPremium ? "Premium" : "Free"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ background: sv.isActive ? "var(--neon-green)" : "var(--bg-tertiary)" }}
                        />
                        <span
                          className="text-xs"
                          style={{ color: sv.isActive ? "var(--neon-green)" : "var(--text-secondary)" }}
                        >
                          {sv.isActive ? "Online" : "Offline"}
                        </span>
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEdit(sv as Server)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                          style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}
                          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#00E5FF44")}
                          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border)")}
                        >
                          <Pencil size={12} color="var(--neon-cyan)" />
                        </button>
                        <button
                          onClick={() => deleteMutation.mutate(sv.id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                          style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}
                          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#FF174444")}
                          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border)")}
                        >
                          <Trash2 size={12} color="var(--neon-red)" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
          <div
            className="w-full max-w-lg rounded-2xl p-6 fade-in"
            style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Server size={18} color="var(--neon-cyan)" />
                <h2 className="font-semibold">{editServer ? "Edit Server" : "Add Server"}</h2>
              </div>
              <button onClick={() => setShowModal(false)}>
                <X size={18} color="var(--text-secondary)" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "name", label: "Server Name", placeholder: "US-East-01" },
                  { key: "ip", label: "IP Address", placeholder: "104.21.1.1" },
                  { key: "country", label: "Country", placeholder: "United States" },
                  { key: "city", label: "City", placeholder: "New York" },
                  { key: "countryCode", label: "Country Code", placeholder: "US" },
                  { key: "ping", label: "Ping (ms)", placeholder: "20", type: "number" },
                  { key: "lat", label: "Latitude", placeholder: "40.7128", type: "number" },
                  { key: "lng", label: "Longitude", placeholder: "-74.006", type: "number" },
                ].map(({ key, label, placeholder, type }) => (
                  <div key={key}>
                    <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                      {label}
                    </label>
                    <input
                      type={type || "text"}
                      value={(form as any)[key]}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          [key]: type === "number" ? Number(e.target.value) : e.target.value,
                        })
                      }
                      placeholder={placeholder}
                      className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                      style={{
                        background: "var(--bg-primary)",
                        border: "1px solid var(--border)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                  Protocol
                </label>
                <select
                  value={form.protocol}
                  onChange={(e) => setForm({ ...form, protocol: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                  style={{
                    background: "var(--bg-primary)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                >
                  <option value="openvpn">OpenVPN</option>
                  <option value="xray">Xray</option>
                  <option value="wireguard">WireGuard</option>
                </select>
              </div>

              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!form.isPremium}
                    onChange={(e) => setForm({ ...form, isPremium: e.target.checked })}
                  />
                  <span className="text-sm">Premium Only</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  <span className="text-sm">Active</span>
                </label>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl text-sm"
                  style={{
                    background: "var(--bg-primary)",
                    border: "1px solid var(--border)",
                    color: "var(--text-secondary)",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2"
                  style={{
                    background: "linear-gradient(135deg, #00E5FF, #2979FF)",
                    color: "#080D1A",
                  }}
                >
                  <Check size={14} />
                  {editServer ? "Update" : "Add Server"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
