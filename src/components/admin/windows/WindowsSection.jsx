// src/components/admin/users/UsersSection.jsx
import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { getWindows, createWindow, updateWindow, deleteWindow } from "@/api/admin";

export default function WindowsSection() {
  const [number, setNumber] = useState("");
  const [list, setList] = useState([]);
  const [editRow, setEditRow] = useState(null);

  const refresh = async () => setList(await getWindows());
  useEffect(() => { refresh(); }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!number) return;
    await createWindow({ number: Number(number) });
    setNumber("");
    await refresh();
  };

  const startEdit = (w) => setEditRow({ ...w });
  const save = async () => {
    await updateWindow(editRow.id, { number: editRow.number, active: editRow.active });
    setEditRow(null);
    await refresh();
  };
  const remove = async (id) => {
    if (!confirm("¿Eliminar ventanilla?")) return;
    await deleteWindow(id);
    await refresh();
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <Card title="Ventanillas">
        {/* Crear */}
        <form onSubmit={create} className="flex flex-wrap items-end gap-2">
          <div className="w-40">
            <Input label="Número" type="number" value={number} onChange={(e) => setNumber(e.target.value)} />
          </div>
          <Button>Agregar</Button>
        </form>

        {/* Lista */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-500">
                <th className="text-left px-2 py-2">Número</th>
                <th className="text-left px-2 py-2">Activo</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {list.map((w) => {
                const editing = editRow?.id === w.id;
                return (
                  <tr key={w.id}>
                    <td className="px-2 py-2">
                      {editing ? (
                        <input
                          className="w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                          type="number"
                          value={editRow.number}
                          onChange={(e) => setEditRow({ ...editRow, number: Number(e.target.value) })}
                        />
                      ) : (w.number)}
                    </td>
                    <td className="px-2 py-2">
                      {editing ? (
                        <select
                          className="w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                          value={String(editRow.active)}
                          onChange={(e) => setEditRow({ ...editRow, active: e.target.value === "true" })}
                        >
                          <option value="true">Sí</option>
                          <option value="false">No</option>
                        </select>
                      ) : w.active ? "Sí" : "No"}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {!editing ? (
                        <>
                          <Button kind="ghost" onClick={() => startEdit(w)}>Editar</Button>{" "}
                          <Button kind="danger" onClick={() => remove(w.id)}>Eliminar</Button>
                        </>
                      ) : (
                        <>
                          <Button onClick={save}>Guardar</Button>{" "}
                          <Button kind="ghost" onClick={() => setEditRow(null)}>Cancelar</Button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
