import { copy, static_amenityLabels } from "@/data/content/pages/admin/RoomsViewPageData.js";
import { apiRequest } from "@/services/frontendApi";
import { useEffect, useState } from "react";
import Sidebar from "@/components/Admin/Sidebar";
import { useRouter } from "@/lib/navigation";
import { googleScriptEnabled } from '@/config/googleScript';
import { integrationCopy } from '@/data/integration';
const settingsCopy = integrationCopy.roomSettings;
function RoomSettings({ room, onSaved }) {
    const [cost, setCost] = useState(String(room.cost));
    const [available, setAvailable] = useState(room.available !== false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const save = async () => {
        const price = Number(cost);
        if (!Number.isFinite(price) || price <= 0 || price > 100000 || Math.abs(price * 100 - Math.round(price * 100)) > 0.000001) { setMessage(settingsCopy.invalid); return; }
        setSaving(true); setMessage('');
        try {
            const response = await apiRequest('/api/rooms', { method: 'PATCH', body: JSON.stringify({ id: room.id, cost: price, available }) });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || settingsCopy.error);
            onSaved({ ...room, cost: price, available });
            setMessage(settingsCopy.saved);
        } catch (error) { setMessage(error.message); }
        finally { setSaving(false); }
    };
    return <div className="min-w-48 space-y-2">
        <label className="block text-sm">{settingsCopy.price}<input aria-label={`${settingsCopy.price}: ${room.name}`} type="number" min="0.01" max="100000" step="0.01" value={cost} disabled={saving} onChange={event => { setCost(event.target.value); setMessage(''); }} className="block w-28 border rounded p-2" /></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={available} disabled={saving} onChange={event => { setAvailable(event.target.checked); setMessage(''); }} />{settingsCopy.available}</label>
        <button disabled={saving} onClick={save} className="bg-green-700 text-white px-3 py-1 rounded disabled:opacity-50">{saving ? settingsCopy.saving : settingsCopy.save}</button>
        <p role="status" className="text-sm">{message}</p>
    </div>;
}
export default function ViewRoomsTablePage() {
    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const router = useRouter();
    const fetchRooms = async () => {
        setLoading(true);
        setError(null);
        try {
            const token = null;
            const res = await apiRequest("/api/rooms?includeUnavailable=true", {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (!res.ok)
                throw new Error(data.error || "Failed to fetch rooms");
            setRooms(data.rooms);
        }
        catch (err) {
            setError(err.message || "Unknown error");
        }
        finally {
            setLoading(false);
        }
    };
    const handleDelete = async (id) => {
        if (!confirm("Are you sure you want to delete this room?"))
            return;
        try {
            const token = null;
            const res = await apiRequest(`/api/rooms?id=${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (!res.ok)
                throw new Error(data.error || "Failed to delete");
            alert("Room deleted successfully");
            fetchRooms();
        }
        catch (err) {
            alert(err.message || "Unknown error");
        }
    };
    useEffect(() => {
        fetchRooms();
    }, []);
    if (loading)
        return (<div className="flex min-h-screen"><Sidebar /><main className="flex-1">
        <p className="text-gray-600 animate-pulse text-lg">{copy.loading_rooms}</p>
      </main></div>);
    if (error)
        return (<div className="flex min-h-screen"><Sidebar /><main className="flex-1">
        <p className="text-red-500 bg-red-50 px-6 py-3 rounded shadow">{error}</p>
      </main></div>);
    const amenityLabels = static_amenityLabels;
    return (<div className="flex h-screen bg-gray-100">
      <Sidebar />

      <div className="flex-1 p-6 overflow-x-auto">
        <h1 className="text-3xl font-bold mb-6 text-green-700">{copy.all_rooms}</h1>
        {googleScriptEnabled && <p className="mb-4 text-gray-600">{integrationCopy.staticRoomsHelp}</p>}

        <table className="min-w-full bg-white rounded-lg shadow overflow-hidden">
          <thead className="bg-green-100">
            <tr>
              <th className="py-2 px-3 text-left">{copy.id}</th>
              <th className="py-2 px-3 text-left">{copy.name}</th>
              <th className="py-2 px-3 text-left">{settingsCopy.heading}</th>
              <th className="py-2 px-3 text-left">{copy.offer}</th>
              <th className="py-2 px-3 text-left">{copy.size_m}</th>
              <th className="py-2 px-3 text-left">{copy.capacity}</th>
              <th className="py-2 px-3 text-left">{copy.bedrooms}</th>
              <th className="py-2 px-3 text-left">{copy.bathrooms}</th>
              <th className="py-2 px-3 text-left">{copy.amenities}</th>
              <th className="py-2 px-3 text-left">{copy.kitchen}</th>
              <th className="py-2 px-3 text-left">{copy.actions}</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => {
            const enabledAmenities = Object.entries(amenityLabels)
                .filter(([key]) => room[key] === "YES")
                .map(([_, label]) => label)
                .join(", ");
            const kitchenItems = room.kitchen
                ? Object.entries(room.kitchen)
                    .filter(([_, val]) => val === "YES")
                    .map(([key]) => key)
                    .join(", ")
                : "None";
            const totalCapacity = room.bedrooms.reduce((sum, b) => sum + b.count, 0);
            return (<tr key={room.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-3">{room.id}</td>
                  <td className="py-2 px-3">{room.name}</td>
                  <td className="py-2 px-3"><RoomSettings room={room} onSaved={updated => setRooms(current => current.map(item => item.id === updated.id ? updated : item))} /></td>
                  <td className="py-2 px-3">{room.offer}{copy.text}</td>
                  <td className="py-2 px-3">{room.size}</td>
                  <td className="py-2 px-3">{totalCapacity}</td>
                  <td className="py-2 px-3">
                    {room.bedrooms.map((b) => `${b.bedType}×${b.count}`).join(", ")}
                  </td>
                  <td className="py-2 px-3">
                    {room.bathrooms
                    .map((b, i) => `Bathroom ${i + 1}: Shower ${b.shower}, Slipper ${b.slipper}, Soap ${b.soap}, Bidet ${b.bidet}`)
                    .join("; ")}
                  </td>
                  <td className="py-2 px-3">{enabledAmenities || "None"}</td>
                  <td className="py-2 px-3">{kitchenItems}</td>
                  <td className="py-2 px-3 flex gap-2">
                    <button disabled={googleScriptEnabled} onClick={() => router.push(`/admin/rooms/edit/${room.id}`)} className="bg-blue-600 text-white py-1 px-2 rounded hover:bg-blue-700 transition disabled:opacity-40">{copy.edit}</button>
                    <button disabled={googleScriptEnabled} onClick={() => handleDelete(room.id)} className="bg-red-600 text-white py-1 px-2 rounded hover:bg-red-700 transition disabled:opacity-40">{copy.delete}</button>
                  </td>
                </tr>);
        })}
          </tbody>
        </table>
      </div>
    </div>);
}
