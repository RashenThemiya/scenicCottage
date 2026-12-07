import { copy } from "@/data/content/pages/admin/RoomEditPageData.js";
import Image from "@/components/compat/Image";
import { apiRequest } from "@/services/frontendApi";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "@/lib/navigation";
import Sidebar from "@/components/Admin/Sidebar";
// ---------------------- COMPONENT ----------------------
export default function EditRoomPage() {
    const router = useRouter();
    const params = useParams();
    const roomId = params.id;
    const [formData, setFormData] = useState({
        name: "",
        cost: "",
        offer: "",
        size: "",
        capacity: "", // ✅ initial value
        ac: "YES",
        wifi: "YES",
        fan: "NO",
        balcony: "NO",
        gardenView: "NO",
        tv: "NO",
        iron: "NO",
        locker: "NO",
        parking: "NO",
        sittingArea: "NO",
        dryingRack: "NO",
        clothRack: "NO",
    });
    const [bedrooms, setBedrooms] = useState([]);
    const [bathrooms, setBathrooms] = useState([]);
    const [kitchen, setKitchen] = useState({
        diningTable: "NO",
        gasCooker: "NO",
        riceCooker: "NO",
        woodStove: "NO",
        fridge: "NO",
        electricKettle: "NO",
        waterBottle: "NO",
    });
    const [images, setImages] = useState([]);
    const [previewImages, setPreviewImages] = useState([]);
    const [existingImages, setExistingImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    // ---------------- FETCH ROOM DATA ------------------
    useEffect(() => {
        async function fetchRoom() {
            try {
                const res = await apiRequest(`/api/rooms?id=${roomId}`);
                const data = await res.json();
                if (!res.ok)
                    throw new Error(data.error || "Room not found");
                const room = data.room;
                setFormData({
                    name: room.name,
                    cost: room.cost.toString(),
                    offer: room.offer?.toString() || "",
                    size: room.size,
                    capacity: room.capacity?.toString() || "", // ✅ fetch capacity
                    ac: room.ac === "AC" || room.ac === "YES" ? "YES" : "NO",
                    wifi: room.wifi,
                    fan: room.fan,
                    balcony: room.balcony,
                    gardenView: room.gardenView,
                    tv: room.tv,
                    iron: room.iron,
                    locker: room.locker,
                    parking: room.parking,
                    sittingArea: room.sittingArea,
                    dryingRack: room.dryingRack,
                    clothRack: room.clothRack,
                });
                setBedrooms(room.bedrooms || []);
                setBathrooms(room.bathrooms || []);
                setKitchen(room.kitchen || kitchen);
                setExistingImages([room.img1, room.img2, room.img3, room.img4].filter(Boolean));
            }
            catch (err) {
                setError(err.message);
            }
            finally {
                setLoading(false);
            }
        }
        fetchRoom();
    }, [roomId]);
    // ---------------- INPUT HANDLERS ------------------
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };
    const handleImageChange = (e) => {
        if (!e.target.files)
            return;
        const files = Array.from(e.target.files).slice(0, 4);
        setImages(files);
        setPreviewImages(files.map((f) => URL.createObjectURL(f)));
    };
    const fileToBase64 = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = (err) => reject(err);
    });
    // ---------------- HANDLE SUBMIT ------------------
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            const token = null;
            const imagesBase64 = {};
            for (let i = 0; i < images.length; i++) {
                imagesBase64[`img${i + 1}`] = await fileToBase64(images[i]);
            }
            const kitchenPayload = Object.values(kitchen).some((v) => v === "YES") ? kitchen : undefined;
            const payload = {
                id: Number(roomId),
                ...formData,
                ac: formData.ac === "YES" ? "AC" : "NonAC",
                cost: Number(formData.cost),
                offer: formData.offer ? Number(formData.offer) : null,
                capacity: Number(formData.capacity), // ✅ send capacity
                bedrooms,
                bathrooms,
                kitchen: kitchenPayload,
                ...imagesBase64,
            };
            const res = await apiRequest("/api/rooms", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok)
                throw new Error(data.error || "Failed to update room");
            alert("Room updated successfully!");
            router.push("/admin/rooms/view");
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setSaving(false);
        }
    };
    // ---------------- RENDER --------------------------
    if (loading)
        return <p className="p-6">{copy.loading}</p>;
    if (error)
        return <p className="p-6 text-red-500">{error}</p>;
    return (<div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 p-8 bg-gray-100 overflow-auto">

        {/* Title */}
        <h1 className="text-4xl font-bold mb-6 text-gray-800">{copy.edit_room}</h1>

        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-lg max-w-5xl mx-auto flex flex-col gap-10">

          {/* ================= BASIC INFO ================= */}
          <Section title={copy.basic_information}>
            <div className="grid grid-cols-2 gap-6">
              <Input label="Room Name" name="name" value={formData.name} onChange={handleChange}/>
              <Input type="number" label="Cost" name="cost" value={formData.cost} onChange={handleChange}/>
              <Input type="number" label="Offer (%)" name="offer" value={formData.offer} onChange={handleChange}/>
              <Input label="Room Size" name="size" value={formData.size} onChange={handleChange}/>
              <Input type="number" label="Capacity" name="capacity" value={formData.capacity} onChange={handleChange}/> {/* ✅ Capacity input */}
            </div>
          </Section>

          {/* ================= AMENITIES ================= */}
          <Section title={copy.amenities}>
            <div className="grid grid-cols-3 gap-6">
              {[
            "ac", "wifi", "fan", "balcony", "gardenView", "tv", "iron",
            "locker", "parking", "sittingArea", "dryingRack", "clothRack",
        ].map((key) => (<SelectYesNo key={key} label={formatLabel(key)} name={key} value={formData[key]} onChange={handleChange}/>))}
            </div>
          </Section>

          {/* ================= BEDROOMS ================= */}
          <Section title={copy.bedrooms} description="Add different bed types available inside this room.">
            {bedrooms.map((b, i) => (<div key={i} className="p-5 rounded-xl border bg-gray-50 mb-4 grid grid-cols-2 gap-6">
                <div>
                  <label className="font-semibold block mb-1">{copy.bed_type}</label>
                  <select value={b.bedType} onChange={(e) => {
                const beds = [...bedrooms];
                beds[i].bedType = e.target.value;
                setBedrooms(beds);
            }} className="border p-2 rounded w-full">
                    <option value="SINGLE">{copy.single}</option>
                    <option value="DOUBLE">{copy.double}</option>
                    <option value="QUEEN">{copy.queen}</option>
                    <option value="KING">{copy.king}</option>
                    <option value="TWIN">{copy.twin}</option>
                    <option value="DOUBLE_ROOM">{copy.double_room}</option>
                    <option value="TRIPLE">{copy.triple}</option>
                    <option value="FAMILY">{copy.family}</option>
                  </select>
                </div>

                <Input type="number" label="Count" value={b.count} onChange={(e) => {
                const beds = [...bedrooms];
                beds[i].count = Number(e.target.value);
                setBedrooms(beds);
            }}/>
              </div>))}

            <AddButton label="Add Bedroom" onClick={() => setBedrooms([...bedrooms, { bedType: "SINGLE", count: 1 }])}/>
          </Section>

          {/* ================= BATHROOMS ================= */}
          <Section title={copy.bathrooms} description="Configure bathroom items included in this room.">
            {bathrooms.map((b, i) => (<div key={i} className="p-5 rounded-xl border bg-gray-50 mb-4 grid grid-cols-4 gap-4">
                {Object.keys(b).map((key) => (<SelectYesNo key={key} label={formatLabel(key)} name={key} value={b[key]} onChange={(e) => {
                    const list = [...bathrooms];
                    list[i][key] = e.target.value;
                    setBathrooms(list);
                }}/>))}
              </div>))}

            <AddButton label="Add Bathroom" onClick={() => setBathrooms([...bathrooms, {
                shower: "YES",
                slipper: "YES",
                soap: "YES",
                bidet: "NO",
                towels: "YES",
                toiletPaper: "YES",
                hotWater: "YES",
                privateBathroom: "YES"
            }])}/>
          </Section>

          {/* ================= KITCHEN ================= */}
          <Section title={copy.kitchen_items} description="List kitchen-related facilities available.">
            <div className="grid grid-cols-3 gap-6">
              {Object.keys(kitchen).map((key) => (<SelectYesNo key={key} label={formatLabel(key)} name={key} value={kitchen[key]} onChange={(e) => setKitchen({ ...kitchen, [key]: e.target.value })}/>))}
            </div>
          </Section>

          {/* ================= IMAGES ================= */}
          <Section title={copy.room_images}>
            <label className="block font-semibold mb-2">{copy.existing_images}</label>
            <div className="flex gap-3 mb-6">
              {existingImages.map((src, i) => (<Image key={i} src={src} className="w-24 h-24 object-cover rounded-lg border"/>))}
            </div>

            <label className="block font-semibold">{copy.upload_new_images_max_4}</label>
            <input type="file" multiple accept="image/*" onChange={handleImageChange} className="block mt-2"/>

            <div className="flex gap-3 mt-3">
              {previewImages.map((src, i) => (<Image key={i} src={src} className="w-24 h-24 rounded-lg object-cover border"/>))}
            </div>
          </Section>

          {/* ================= SUBMIT ================= */}
          <button className="bg-green-600 hover:bg-green-700 transition text-white px-8 py-3 rounded-lg text-lg font-semibold" disabled={saving}>
            {saving ? "Saving..." : "Update Room"}
          </button>

        </form>
      </div>
    </div>);
}
// ---------------------- UI COMPONENTS ----------------------
function Section({ title, description, children }) {
    return (<div>
      <h2 className="text-2xl font-semibold mb-1 text-gray-900">{title}</h2>
      {description && <p className="text-gray-500 mb-4">{description}</p>}
      {children}
    </div>);
}
function AddButton({ label, onClick }) {
    return (<button type="button" className="bg-blue-500 hover:bg-blue-600 transition text-white px-4 py-2 rounded-lg" onClick={onClick}>{copy.text}{label}
    </button>);
}
function formatLabel(key) {
    return key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase());
}
function Input({ label, name, value, onChange, type = "text" }) {
    return (<div className="flex flex-col">
      <label className="font-semibold mb-1">{label}</label>
      <input type={type} name={name} value={value} onChange={onChange} className="border p-2 rounded"/>
    </div>);
}
function SelectYesNo({ label, name, value, onChange }) {
    return (<div className="flex flex-col">
      <label className="font-semibold mb-1">{label}</label>
      <select name={name} value={value} onChange={onChange} className="border p-2 rounded">
        <option value="YES">{copy.yes}</option>
        <option value="NO">{copy.no}</option>
      </select>
    </div>);
}
