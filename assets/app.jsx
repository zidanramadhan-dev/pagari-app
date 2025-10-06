const { useState, useMemo, useEffect, useRef } = React;

// --- UI helpers
function Button({ className="", children, onClick, type="button" }) {
  return <button type={type} onClick={onClick} className={`rounded-2xl px-4 py-2 font-medium shadow-sm hover:shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed border ${className}`}>{children}</button>
}
function Card({ className="", children }) {
  return <div className={`rounded-2xl border border-green-200 bg-white dark:bg-gray-900 shadow-sm ${className}`}>{children}</div>;
}
function CardBody({ className="", children }) {
  return <div className={`p-4 ${className}`}>{children}</div>;
}
function Input(props) {
  const { className="", ...rest } = props;
  return <input className={`w-full rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-400 dark:bg-gray-800 dark:border-gray-700 ${className}`} {...rest} />;
}
function Select(props) {
  const { className="", ...rest } = props;
  return <select className={`w-full rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-400 dark:bg-gray-800 dark:border-gray-700 ${className}`} {...rest} />;
}
const Label = ({children}) => <label className="text-sm text-gray-600 dark:text-gray-300">{children}</label>;

// --- Data
const TABS = [
  { key: "dashboard", label: "Beranda" },
  { key: "nutrisi", label: "Nutrisi" },
  { key: "gula", label: "Pemantauan Gula" },
  { key: "harian", label: "Lacak Gula Harian" },
  { key: "riwayat", label: "Riwayat" },
  { key: "pengingat", label: "Pengingat" },
  { key: "pengaturan", label: "Pengaturan" },
];

const CATEGORY_META = [
  { key: "rendah_gula", label: "Rendah Gula" },
  { key: "tinggi_protein", label: "Tinggi Protein" },
  { key: "tinggi_serat", label: "Tinggi Serat" },
  { key: "rendah_karbo", label: "Rendah Karbo" },
];

const MOCK_FOODS = [
  { name: "Greek Yogurt Plain", sugar: 4, protein: 17, fiber: 0, carbs: 6, cat: "tinggi_protein" },
  { name: "Apel (kecil)", sugar: 10, protein: 0, fiber: 2.4, carbs: 14, cat: "rendah_gula" },
  { name: "Tahu Kukus", sugar: 1, protein: 8, fiber: 0, carbs: 3, cat: "tinggi_protein" },
  { name: "Brokoli Rebus", sugar: 2, protein: 3, fiber: 2.6, carbs: 7, cat: "tinggi_serat" },
  { name: "Oatmeal", sugar: 1, protein: 5, fiber: 4, carbs: 27, cat: "tinggi_serat" },
  { name: "Nasi Putih (porsi kecil)", sugar: 0, protein: 3, fiber: 0.3, carbs: 36, cat: "rendah_gula" },
  { name: "Dada Ayam Panggang", sugar: 0, protein: 31, fiber: 0, carbs: 0, cat: "tinggi_protein" },
  { name: "Roti Gandum", sugar: 3, protein: 4, fiber: 3, carbs: 12, cat: "tinggi_serat" },
  { name: "Alpukat", sugar: 1, protein: 2, fiber: 7, carbs: 9, cat: "rendah_karbo" },
];

const toDateKey = (d) => new Date(d).toISOString().slice(0, 10);

// --- Chart component using Chart.js
function LineChartSimple({ dataPoints, labels }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (chartRef.current) {
      chartRef.current.destroy();
    }
    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Gula Darah (mg/dL)',
          data: dataPoints,
          tension: 0.3,
          pointRadius: 3,
          borderWidth: 3,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: true }
        },
        scales: {
          y: { min: 70, max: 200 }
        }
      }
    });
    return () => { if (chartRef.current) chartRef.current.destroy(); };
  }, [dataPoints, labels]);

  return <canvas ref={canvasRef} className="w-full h-full"></canvas>;
}

function App() {
  const [user, setUser] = useState(null);
  const [active, setActive] = useState("dashboard");
  const [dark, setDark] = useState(false);

  // Nutrisi
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const foods = useMemo(() => {
    return MOCK_FOODS.filter((f) => (cat === "all" || f.cat === cat) && f.name.toLowerCase().includes(q.toLowerCase()));
  }, [cat, q]);

  // Gula
  const [gLogs, setGLogs] = useState([
    { time: new Date(Date.now() - 86400000 * 3).toISOString(), value: 98 },
    { time: new Date(Date.now() - 86400000 * 2).toISOString(), value: 112 },
    { time: new Date(Date.now() - 86400000 * 1).toISOString(), value: 126 },
  ]);
  const [gInput, setGInput] = useState({ value: "", when: toDateKey(new Date()) + "T08:00" });
  const addGula = () => {
    const v = Number(gInput.value);
    if (!v || v <= 0) return;
    setGLogs(prev => [...prev, { time: new Date(gInput.when).toISOString(), value: v }]);
    setGInput({ value: "", when: toDateKey(new Date()) + "T08:00" });
  };
  const chartLabels = useMemo(() => gLogs.slice().sort((a,b)=>new Date(a.time)-new Date(b.time)).map(d =>
    new Date(d.time).toLocaleDateString(undefined, { month: "short", day: "2-digit" })
  ), [gLogs]);
  const chartPoints = useMemo(() => gLogs.slice().sort((a,b)=>new Date(a.time)-new Date(b.time)).map(d => d.value), [gLogs]);

  const latestVal = gLogs.length ? gLogs[gLogs.length - 1].value : null;
  const status = latestVal == null ? "" : latestVal < 100 ? "Normal" : latestVal < 126 ? "Prediabetes" : "Diabetes";
  const statusColor = latestVal == null ? "text-gray-500" : latestVal < 100 ? "text-green-700" : latestVal < 126 ? "text-yellow-600" : "text-red-600";

  // Diary
  const DAILY_LIMIT = 50;
  const [diary, setDiary] = useState([
    { id: 1, item: "Teh tawar", sugar: 0, date: toDateKey(new Date()) },
    { id: 2, item: "Roti gandum", sugar: 3, date: toDateKey(new Date()) },
  ]);
  const [entry, setEntry] = useState({ item: "", sugar: "", date: toDateKey(new Date()) });
  const addDiary = () => {
    const s = Number(entry.sugar);
    if (!entry.item || !s || s < 0) return;
    setDiary(prev => [...prev, { id: Date.now(), item: entry.item, sugar: s, date: entry.date }]);
    setEntry({ item: "", sugar: "", date: toDateKey(new Date()) });
  };
  const todayKey = toDateKey(new Date());
  const todaySugar = diary.filter(d => d.date === todayKey).reduce((a,b)=>a+b.sugar, 0);
  const pct = Math.min(100, Math.round((todaySugar / DAILY_LIMIT) * 100));

  // Pengingat
  const [reminders, setReminders] = useState([{ id: 1, text: "Minum obat pagi", when: toDateKey(new Date()) + " 07:00" }]);
  const [rem, setRem] = useState({ text: "", when: toDateKey(new Date()) + " 07:00" });
  const addReminder = () => {
    if (!rem.text) return;
    setReminders(r => [...r, { id: Date.now(), text: rem.text, when: rem.when }]);
    setRem({ text: "", when: toDateKey(new Date()) + " 07:00" });
  };

  // Auth (mock)
  const [auth, setAuth] = useState({ mode: "login", name: "", phone: "", email: "", password: "", gender: "" });
  const loggedIn = !!user;

  useEffect(() => {
    const html = document.documentElement;
    if (dark) html.classList.add("dark"); else html.classList.remove("dark");
  }, [dark]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 backdrop-blur bg-white/70 dark:bg-gray-900/70 border-b border-green-100 dark:border-gray-800">
        <div className="mx-auto max-w-6xl flex items-center justify-between p-3 gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl bg-green-500 grid place-items-center text-white font-bold">N</div>
            <div className="font-extrabold text-xl tracking-tight">NamaApp</div>
            <span className="ml-2 rounded-full bg-green-100 dark:bg-gray-800 px-2 py-0.5 text-xs text-green-700 dark:text-gray-300">Prototype</span>
          </div>
          <div className="flex items-center gap-2">
            <Button className="bg-white dark:bg-gray-800" onClick={() => setDark(d => !d)}>{dark ? "Light" : "Dark"}</Button>
            {loggedIn ? (
              <>
                <Button className="bg-green-600 text-white" onClick={() => setActive("dashboard")}>Beranda</Button>
                <Button onClick={() => { setUser(null); setActive("dashboard"); }}>Keluar</Button>
              </>
            ) : (
              <>
                <Button className="bg-green-600 text-white" onClick={() => setAuth(a => ({...a, mode: "login"}))}>Masuk</Button>
                <Button onClick={() => setAuth(a => ({...a, mode: "register"}))}>Daftar</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-6">
        {!loggedIn ? (
          <Auth auth={auth} setAuth={setAuth} onLogin={(u) => setUser(u)} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <aside className="lg:col-span-3">
              <Card>
                <CardBody>
                  <div className="mb-4">
                    <div className="text-sm text-gray-500 dark:text-gray-300">Halo,</div>
                    <div className="text-xl font-semibold">{greeting()}, {user?.name?.split(" ")[0] || "Pengguna"}</div>
                  </div>
                  <nav className="grid gap-2">
                    {TABS.map(t => (
                      <Button key={t.key} onClick={() => setActive(t.key)} className={`${active===t.key ? "bg-green-600 text-white" : "bg-white dark:bg-gray-800"}`}>
                        {t.label}
                      </Button>
                    ))}
                  </nav>
                </CardBody>
              </Card>
            </aside>

            <section className="lg:col-span-9">
              {active === "dashboard" && <Dashboard setActive={setActive} todaySugar={todaySugar} limit={50} latestVal={latestVal} status={status} />}
              {active === "nutrisi" && <Nutrisi q={q} setQ={setQ} cat={cat} setCat={setCat} foods={foods} />}
              {active === "gula" && <PemantauanGula gInput={gInput} setGInput={setGInput} addGula={addGula} labels={chartLabels} points={chartPoints} status={status} statusColor={statusColor} />}
              {active === "harian" && <Harian entry={entry} setEntry={setEntry} addDiary={addDiary} diary={diary} todaySugar={todaySugar} limit={50} pct={pct} />}
              {active === "riwayat" && <Riwayat gLogs={gLogs} diary={diary} />}
              {active === "pengingat" && <Pengingat rem={rem} setRem={setRem} addReminder={addReminder} reminders={reminders} />}
              {active === "pengaturan" && <Pengaturan user={user} setUser={setUser} />}
            </section>
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-6xl p-6 text-center text-sm text-gray-500 dark:text-gray-400">
        © {new Date().getFullYear()} NamaApp · Prototype demo fitur utama.
      </footer>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 19) return "Selamat sore";
  return "Selamat malam";
}

function Auth({ auth, setAuth, onLogin }) {
  const onSubmit = (e) => {
    e.preventDefault();
    const name = auth.mode === "register" ? auth.name || "Pengguna" : (auth.email?.split("@")[0] || "Pengguna");
    onLogin({ name, email: auth.email });
  };
  return (
    <div className="mx-auto max-w-2xl grid gap-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Selamat datang di NamaApp</h1>
        <p className="text-gray-600 dark:text-gray-300 mt-2">Kelola nutrisi, lacak gula harian, dan pantau gula darah Anda.</p>
      </div>
      <Card>
        <CardBody>
          <div className="flex gap-3 mb-4">
            <Button className={`${auth.mode==="login" ? "bg-green-600 text-white" : "bg-white dark:bg-gray-800"}`} onClick={() => setAuth(a => ({...a, mode: "login"}))}>Masuk</Button>
            <Button className={`${auth.mode==="register" ? "bg-green-600 text-white" : "bg-white dark:bg-gray-800"}`} onClick={() => setAuth(a => ({...a, mode: "register"}))}>Daftar</Button>
          </div>

          <form onSubmit={onSubmit} className="grid gap-4">
            {auth.mode === "register" && (
              <>
                <div>
                  <Label>Nama</Label>
                  <Input required value={auth.name} onChange={e => setAuth(a => ({...a, name: e.target.value}))} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Jenis Kelamin</Label>
                    <Select value={auth.gender} onChange={e => setAuth(a => ({...a, gender: e.target.value}))}>
                      <option value="">Pilih</option>
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </Select>
                  </div>
                  <div>
                    <Label>No. Telepon</Label>
                    <Input value={auth.phone} onChange={e => setAuth(a => ({...a, phone: e.target.value}))} />
                  </div>
                </div>
              </>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Email</Label>
                <Input required type="email" value={auth.email} onChange={e => setAuth(a => ({...a, email: e.target.value}))} />
              </div>
              <div>
                <Label>Kata Sandi</Label>
                <Input required type="password" value={auth.password} onChange={e => setAuth(a => ({...a, password: e.target.value}))} />
              </div>
            </div>
            <Button type="submit" className="bg-green-600 text-white">{auth.mode === "login" ? "Masuk" : "Buat Akun"}</Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}

function Dashboard({ setActive, todaySugar, limit, latestVal, status }) {
  const CARDS = [
    { key: "nutrisi", title: "Nutrisi", desc: "Rekomendasi makanan sesuai kategori." },
    { key: "gula", title: "Pemantauan Gula", desc: "Catat dan lihat tren gula darah." },
    { key: "harian", title: "Lacak Gula Harian", desc: "Food diary & progres harian." },
    { key: "riwayat", title: "Riwayat", desc: "Tabel & grafik ringkas." },
  ];
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardBody>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-300">Asupan Gula Hari Ini</div>
                <div className="text-3xl font-bold">{todaySugar}g <span className="text-base font-normal text-gray-500 dark:text-gray-300">/ {limit}g</span></div>
              </div>
              <div className={`h-10 w-10 rounded-full grid place-items-center ${todaySugar<=limit ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                {todaySugar<=limit ? "✓" : "!"}
              </div>
            </div>
            <div className="mt-3 h-3 w-full rounded-full bg-gray-200 dark:bg-gray-700">
              <div className={`${todaySugar<=limit ? "bg-green-500" : "bg-red-500"} h-3 rounded-full`} style={{width: `${Math.min(100, (todaySugar/limit)*100)}%`}}></div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="text-sm text-gray-600 dark:text-gray-300">Status Gula Darah Terakhir</div>
            <div className="text-3xl font-bold mt-1">{latestVal ?? "—"} <span className="text-base font-normal text-gray-500 dark:text-gray-300">mg/dL</span></div>
            <div className={`mt-1 text-sm ${status==="Normal"?"text-green-700":status==="Prediabetes"?"text-yellow-600":"text-red-600"}`}>{status || "Belum ada data"}</div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {CARDS.map(c => (
          <Card key={c.key} className="cursor-pointer hover:shadow-md" onClick={() => setActive(c.key)}>
            <CardBody>
              <div className="font-semibold">{c.title}</div>
              <div className="text-sm text-gray-600 dark:text-gray-300">{c.desc}</div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Nutrisi({ q, setQ, cat, setCat, foods }) {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[240px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔎</span>
          <Input placeholder="Cari makanan..." value={q} onChange={e=>setQ(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Button className={`${cat==="all"?"bg-green-600 text-white":"bg-white dark:bg-gray-800"}`} onClick={()=>setCat("all")}>Semua</Button>
          {CATEGORY_META.map(c => (
            <Button key={c.key} className={`${cat===c.key?"bg-green-600 text-white":"bg-white dark:bg-gray-800"}`} onClick={()=>setCat(c.key)}>{c.label}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {foods.map((f, i) => (
          <Card key={i}>
            <CardBody>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold">{f.name}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">{CATEGORY_META.find(x=>x.key===f.cat)?.label || ""}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <Badge label="Gula" value={`${f.sugar} g`} />
                  <Badge label="Protein" value={`${f.protein} g`} />
                  <Badge label="Serat" value={`${f.fiber} g`} />
                  <Badge label="Karbo" value={`${f.carbs} g`} />
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Badge({ label, value }) {
  return <div className="rounded-xl border px-2 py-1 bg-green-50 border-green-200 text-green-800 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 text-xs font-medium text-center">{label}: {value}</div>;
}

function PemantauanGula({ gInput, setGInput, addGula, labels, points, status, statusColor }) {
  return (
    <div className="grid gap-6">
      <Card>
        <CardBody>
          <div className="grid md:grid-cols-3 gap-4 items-end">
            <div>
              <Label>Hasil cek gula (mg/dL)</Label>
              <Input type="number" placeholder="mis. 110" value={gInput.value} onChange={e=>setGInput(s=>({...s, value: e.target.value}))} />
            </div>
            <div>
              <Label>Waktu</Label>
              <Input type="datetime-local" value={gInput.when} onChange={e=>setGInput(s=>({...s, when: e.target.value}))} />
            </div>
            <div>
              <Button className="bg-green-600 text-white" onClick={addGula}>➕ Simpan</Button>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold">Tren Gula Darah</div>
            <div className={`text-sm ${statusColor}`}>Status: {status || "—"}</div>
          </div>
          <div className="h-72">
            <LineChartSimple dataPoints={points} labels={labels} />
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function Harian({ entry, setEntry, addDiary, diary, todaySugar, limit, pct }) {
  const over = todaySugar > limit;
  return (
    <div className="grid gap-6">
      <Card>
        <CardBody>
          <div className="grid md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2">
              <Label>Nama makanan/minuman</Label>
              <Input value={entry.item} onChange={e=>setEntry(s=>({...s, item: e.target.value}))} placeholder="mis. Teh manis" />
            </div>
            <div>
              <Label>Gula (g)</Label>
              <Input type="number" value={entry.sugar} onChange={e=>setEntry(s=>({...s, sugar: e.target.value}))} placeholder="mis. 12" />
            </div>
            <div>
              <Label>Tanggal</Label>
              <Input type="date" value={entry.date} onChange={e=>setEntry(s=>({...s, date: e.target.value}))} />
            </div>
          </div>
          <div className="mt-4">
            <Button className="bg-green-600 text-white" onClick={addDiary}>➕ Tambah</Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-300">Total gula hari ini</div>
              <div className="text-3xl font-bold">{todaySugar}g <span className="text-base font-normal text-gray-500 dark:text-gray-300">/ {limit}g</span></div>
            </div>
            <div className={`h-10 w-10 rounded-full grid place-items-center ${over ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>{over ? "!" : "✓"}</div>
          </div>
          <div className="mt-3 h-3 w-full rounded-full bg-gray-200 dark:bg-gray-700">
            <div className={`${over ? "bg-red-500" : "bg-green-500"} h-3 rounded-full`} style={{width: `${pct}%`}}></div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <div className="font-semibold mb-3">Food Diary</div>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600 dark:text-gray-300">
                  <th className="py-2 pr-3">Tanggal</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Gula (g)</th>
                </tr>
              </thead>
              <tbody>
                {diary.slice().reverse().map(d => (
                  <tr key={d.id} className="border-top border-gray-200 dark:border-gray-700">
                    <td className="py-2 pr-3">{d.date}</td>
                    <td className="py-2 pr-3">{d.item}</td>
                    <td className="py-2 pr-3">{d.sugar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function Riwayat({ gLogs, diary }) {
  const byDateSugar = diary.reduce((acc, d) => {
    acc[d.date] = (acc[d.date] || 0) + d.sugar;
    return acc;
  }, {});
  const toKey = (t) => new Date(t).toISOString().slice(0,10);
  const days = Array.from(new Set([...gLogs.map(g => toKey(g.time)), ...Object.keys(byDateSugar)])).sort();
  const mean = arr => arr.length ? Math.round((arr.reduce((a,b)=>a+b,0)/arr.length)*10)/10 : null;

  return (
    <div className="grid gap-6">
      <Card>
        <CardBody>
          <div className="font-semibold mb-3">Ringkasan Harian</div>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600 dark:text-gray-300">
                  <th className="py-2 pr-3">Tanggal</th>
                  <th className="py-2 pr-3">Gula Darah (mg/dL)</th>
                  <th className="py-2 pr-3">Asupan Gula (g)</th>
                </tr>
              </thead>
              <tbody>
                {days.map(d => (
                  <tr key={d} className="border-t border-gray-200 dark:border-gray-700">
                    <td className="py-2 pr-3">{d}</td>
                    <td className="py-2 pr-3">{mean(gLogs.filter(g => toKey(g.time)===d).map(g=>g.value)) ?? "—"}</td>
                    <td className="py-2 pr-3">{byDateSugar[d] ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function Pengingat({ rem, setRem, addReminder, reminders }) {
  return (
    <div className="grid gap-6">
      <Card>
        <CardBody>
          <div className="grid md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <Label>Judul Pengingat</Label>
              <Input value={rem.text} onChange={e=>setRem(s=>({...s, text: e.target.value}))} placeholder="mis. Cek gula malam" />
            </div>
            <div>
              <Label>Waktu</Label>
              <Input value={rem.when} onChange={e=>setRem(s=>({...s, when: e.target.value}))} />
            </div>
          </div>
          <div className="mt-4">
            <Button className="bg-green-600 text-white" onClick={addReminder}>➕ Tambah</Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <div className="font-semibold mb-3">Daftar Pengingat</div>
          <ul className="grid gap-2">
            {reminders.slice().reverse().map(r => (
              <li key={r.id} className="flex items-center justify-between rounded-xl border dark:border-gray-700 p-3">
                <div>
                  <div className="font-medium">{r.text}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">{r.when}</div>
                </div>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}

function Pengaturan({ user, setUser }) {
  const [form, setForm] = useState({ name: user?.name || "", lang: "id", notif: true });
  return (
    <div className="grid gap-6">
      <Card>
        <CardBody>
          <div className="font-semibold mb-4">Profil</div>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <Label>Nama</Label>
              <Input value={form.name} onChange={e=>setForm(f=>({...f, name: e.target.value}))} />
            </div>
            <div>
              <Label>Bahasa</Label>
              <Select value={form.lang} onChange={e=>setForm(f=>({...f, lang: e.target.value}))}>
                <option value="id">Indonesia</option>
                <option value="en">English</option>
              </Select>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <input id="notif" type="checkbox" checked={form.notif} onChange={e=>setForm(f=>({...f, notif: e.target.checked}))} />
            <label htmlFor="notif" className="text-sm text-gray-600 dark:text-gray-300">Aktifkan notifikasi</label>
          </div>
          <div className="mt-4">
            <Button className="bg-green-600 text-white" onClick={() => setUser(u => ({...u, name: form.name }))}>Simpan</Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
