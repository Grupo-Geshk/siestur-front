// src/components/admin/users/UsersSection.jsx
import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { getUsers, createUser, updateUser, deleteUser } from "@/api/admin";

function filteredUsers(list, q, role) {
  const text = (q || "").toLowerCase().trim();
  return (list || [])
    .filter((u) =>
      !text
        ? true
        : (u.name || "").toLowerCase().includes(text) ||
          (u.email || "").toLowerCase().includes(text)
    )
    .filter((u) => (!role ? true : u.role === role));
}

export default function UsersSection() {
  const empty = { name: "", email: "", password: "", role: "Colaborador" };
  const [form, setForm] = useState(empty);
  const [list, setList] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const refresh = async () => setList(await getUsers());
  useEffect(() => { refresh(); }, []);

  const save = async (e) => {
    e.preventDefault();
    if (!form.id) {
      await createUser(form);
    } else {
      const { id, name, email, role, active, newPassword } = form;
      await updateUser(id, { name, email, role, active, newPassword });
    }
    setForm(empty);
    await refresh();
  };

  const edit = (u) => setForm({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active, password: "", newPassword: "" });
  const remove = async (u) => {
    const phrase = `Eliminar ${u.name}`;
    const typed = prompt(`Para confirmar, escribe exactamente: "${phrase}"`);
    if (typed !== phrase) return;
    await deleteUser(u.id);
    await refresh();
  };

  return (
    <div className="grid gap-6 md:grid-cols-12">
      {/* Panel: Crear / Editar */}
      <div className="md:col-span-5 lg:col-span-4">
        <Card
          title={
            <div className="flex items-center gap-2">
              <span>{form.id ? "Editar usuario" : "Nuevo usuario"}</span>
              <span className={[
                "rounded-full px-2 py-0.5 text-xs",
                form.id ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700",
              ].join(" ")}
              >
                {form.id ? "Editando" : "Crear"}
              </span>
            </div>
          }
          right={form.id && (
            <button type="button" onClick={() => setForm(empty)} className="text-xs text-slate-500 hover:text-slate-700" title="Cancelar edición">
              Cancelar
            </button>
          )}
        >
          <form onSubmit={save} className="grid gap-3 sm:gap-4">
            <Input label="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Correo" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <label className="w-full">
              <span className="block text-xs font-medium text-slate-600 mb-1">Rol</span>
              <select
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option>Colaborador</option>
                <option>Admin</option>
              </select>
            </label>

            {!form.id && (
              <Input label="Contraseña" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            )}

            {!!form.id && (
              <>
                <Input label="Nueva contraseña (opcional)" value={form.newPassword || ""} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
                <label className="w-full">
                  <span className="block text-xs font-medium text-slate-600 mb-1">Activo</span>
                  <select
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                    value={String(form.active ?? true)}
                    onChange={(e) => setForm({ ...form, active: e.target.value === "true" })}
                  >
                    <option value="true">Sí</option>
                    <option value="false">No</option>
                  </select>
                </label>
              </>
            )}

            <div className="flex items-center gap-2 pt-1">
              <Button>{form.id ? "Actualizar" : "Crear"}</Button>
              {form.id && <Button type="button" kind="ghost" onClick={() => setForm(empty)}>Cancelar</Button>}
            </div>
          </form>
        </Card>
      </div>

      {/* Lista / Buscador */}
      <div className="md:col-span-7 lg:col-span-8">
        <Card title="Usuarios" right={<small className="text-slate-500">{list.length} registro(s)</small>}>
          {/* Toolbar */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-64">
              <Input placeholder="Buscar por nombre o email…" value={search || ""} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <label className="ml-auto flex items-center gap-2 text-xs text-slate-600">
              Rol
              <select
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">Todos</option>
                <option value="Admin">Admin</option>
                <option value="Colaborador">Colaborador</option>
              </select>
            </label>
          </div>

          {/* Tabla */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-500">
                  <th className="text-left px-2 py-2">Nombre</th>
                  <th className="text-left px-2 py-2">Email</th>
                  <th className="text-left px-2 py-2">Rol</th>
                  <th className="text-left px-2 py-2">Estado</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredUsers(list, search, roleFilter).map((u) => (
                  <tr key={u.id}>
                    <td className="px-2 py-2">{u.name}</td>
                    <td className="px-2 py-2">{u.email}</td>
                    <td className="px-2 py-2">
                      <span className={[
                        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                        u.role === "Admin" ? "bg-indigo-50 text-indigo-700" : "bg-blue-50 text-blue-700",
                      ].join(" ")}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <span className={[
                        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                        u.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600",
                      ].join(" ")}>
                        {u.active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right">
                      <Button kind="ghost" onClick={() => edit(u)}>Editar</Button>{" "}
                      <Button kind="danger" onClick={() => remove(u)}>Eliminar</Button>
                    </td>
                  </tr>
                ))}
                {filteredUsers(list, search, roleFilter).length === 0 && (
                  <tr>
                    <td className="px-2 py-6 text-center text-slate-500" colSpan={5}>
                      No hay resultados con los filtros actuales.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
