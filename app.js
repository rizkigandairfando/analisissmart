(() => {
  const cfg = window.FINSIGHT_CONFIG || {};
  const hasConfig = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  const client = hasConfig && window.supabase ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  const $ = id => document.getElementById(id);
  let mode = "login", entries = [], user = null, profile = {};
  const labels = {income:"Pendapatan",expense:"Pengeluaran",asset:"Aset",liability:"Utang"};
  const money = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n||0));
  const dateNow = new Date().toISOString().slice(0,10);
  $("entryDate").value = dateNow;

  function message(id, text, good=false){ const el=$(id); el.textContent=text; el.style.color=good?"#15966b":"#c45468"; }
  function setMode(next){
    mode=next; $("loginTab").classList.toggle("active",mode==="login"); $("registerTab").classList.toggle("active",mode==="register");
    ["nameField","businessField","kindField"].forEach(id=>$(id).classList.toggle("hidden",mode!=="register"));
    $("authTitle").textContent=mode==="login"?"Masuk ke akun":"Buat akun FINSIGHT";
    $("authSubmit").textContent=mode==="login"?"Masuk":"Buat akun gratis";
    $("authMessage").textContent="";
  }
  $("loginTab").onclick=()=>setMode("login"); $("registerTab").onclick=()=>setMode("register");

  function showApp(){
    $("authView").classList.add("hidden"); $("appView").classList.remove("hidden");
    const name=profile.full_name || user.email || "Pengguna", business=profile.business_name || "Usaha Anda";
    $("sideUser").textContent=name; $("sideBusiness").textContent=business; $("topBusiness").textContent=business;
    $("welcomeTitle").textContent="Ringkasan "+business;
    $("infoBusiness").textContent=business; $("infoKind").textContent=profile.business_kind||"Belum diisi";
    $("avatar").textContent=$("topAvatar").textContent=(name[0]||"F").toUpperCase();
  }
  function showAuth(){ $("appView").classList.add("hidden"); $("authView").classList.remove("hidden"); }

  $("authForm").addEventListener("submit",async e=>{
    e.preventDefault();
    if(!client){ message("authMessage","Konfigurasi Supabase belum diisi. Buka public/config.js dan ikuti README."); return; }
    const email=$("email").value.trim(), password=$("password").value;
    $("authSubmit").disabled=true; $("authSubmit").textContent="Memproses...";
    try{
      if(mode==="register"){
        const full_name=$("fullName").value.trim(), business_name=$("businessName").value.trim(), business_kind=$("businessKind").value.trim();
        if(!full_name){throw new Error("Nama lengkap wajib diisi.");}
        const {data,error}=await client.auth.signUp({email,password,options:{data:{full_name,business_name,business_kind}}});
        if(error) throw error;
        if(data.session){ user=data.user; profile={full_name,business_name,business_kind}; await loadEntries(); showApp(); }
        else message("authMessage","Pendaftaran berhasil. Periksa email untuk verifikasi sebelum masuk.",true);
      }else{
        const {data,error}=await client.auth.signInWithPassword({email,password}); if(error) throw error;
        user=data.user; await loadProfile(); await loadEntries(); showApp();
      }
    }catch(err){message("authMessage",err.message||"Terjadi kesalahan.");}
    finally{$("authSubmit").disabled=false;$("authSubmit").textContent=mode==="login"?"Masuk":"Buat akun gratis";}
  });

  async function loadProfile(){
    const meta=user.user_metadata||{};
    profile={full_name:meta.full_name||user.email,business_name:meta.business_name||"Usaha Anda",business_kind:meta.business_kind||""};
  }
  async function loadEntries(){
    const {data,error}=await client.from("business_entries").select("*").order("entry_date",{ascending:false}).limit(1000);
    if(error) throw error; entries=data||[]; render();
  }
  function totals(){
    const sum=type=>entries.filter(x=>x.entry_type===type).reduce((a,x)=>a+Number(x.amount),0);
    const income=sum("income"),expense=sum("expense"),asset=sum("asset"),liability=sum("liability");
    return {income,expense,profit:income-expense,asset,liability,equity:asset-liability,margin:income?((income-expense)/income*100):0,dta:asset?liability/asset*100:0};
  }
  function render(){
    const t=totals();
    $("incomeTotal").textContent=money(t.income);$("expenseTotal").textContent=money(t.expense);$("profitTotal").textContent=money(t.profit);$("assetTotal").textContent=money(t.asset);
    $("aProfit").textContent=money(t.profit);$("aMargin").textContent=t.margin.toFixed(1)+"%";$("aDta").textContent=t.dta.toFixed(1)+"%";$("aEquity").textContent=money(t.equity);
    $("rIncome").textContent=money(t.income);$("rExpense").textContent=money(t.expense);$("rProfit").textContent=money(t.profit);$("rAsset").textContent=money(t.asset);$("rLiability").textContent=money(t.liability);
    $("entryCount").textContent=entries.length;
    const rows=entries.slice(0,5).map(rowHTML).join("")||'<tr><td colspan="4" class="empty">Belum ada data.</td></tr>';
    $("recentRows").innerHTML=rows;
    $("allRows").innerHTML=entries.map(rowHTML).join("")||'<tr><td colspan="5" class="empty">Belum ada data.</td></tr>';
    const max=Math.max(t.income,t.expense,1), h1=Math.max(3,t.income/max*140),h2=Math.max(3,t.expense/max*140);
    $("barChart").innerHTML=`<div class="bar-group"><div class="bar income" style="height:${h1}px" title="${money(t.income)}"></div><div class="bar expense" style="height:${h2}px" title="${money(t.expense)}"></div></div>`;
    const notes=[];
    notes.push(t.profit>=0?["Laba usaha positif",`Pendapatan lebih besar atau sama dengan pengeluaran sebesar ${money(t.profit)}.`,"ok"]:["Usaha mengalami rugi",`Pengeluaran melebihi pendapatan sebesar ${money(Math.abs(t.profit))}.`,"warn"]);
    if(t.income) notes.push(["Margin laba",`Margin laba tercatat ${t.margin.toFixed(1)}%. ${t.margin>=20?"Margin berada pada 20% atau lebih.":t.margin>=10?"Margin positif, tetapi masih di bawah 20%.":"Margin relatif rendah; tinjau kembali pendapatan dan biaya."}`,"ok"]);
    else notes.push(["Data pendapatan belum tersedia","Tambahkan catatan pendapatan untuk menghitung margin laba.","warn"]);
    if(t.asset) notes.push(["Rasio utang terhadap aset",`Utang setara ${t.dta.toFixed(1)}% dari aset yang dicatat. ${t.dta<=50?"Proporsi utang tidak melebihi 50% aset.":"Proporsi utang melebihi 50% aset; tinjau kewajiban usaha."}`,t.dta<=50?"ok":"warn"]);
    else notes.push(["Data aset belum tersedia","Tambahkan nilai aset untuk menghitung rasio utang terhadap aset.","warn"]);
    $("interpretations").innerHTML=notes.map(n=>`<div class="interpretation ${n[2]}"><b>${n[0]}</b>${n[1]}</div>`).join("");
  }
  function rowHTML(x){
    const date=new Date(x.entry_date+"T00:00:00").toLocaleDateString("id-ID");
    const canDelete=!!user;
    return `<tr><td>${date}</td><td>${escapeHTML(x.description)}</td><td><span class="pill ${x.entry_type}">${labels[x.entry_type]||x.entry_type}</span></td><td>${money(x.amount)}</td>${canDelete?`<td><button class="text-btn delete-btn" data-id="${x.id}">Hapus</button></td>`:""}</tr>`;
  }
  function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  $("entryForm").addEventListener("submit",async e=>{
    e.preventDefault(); if(!client||!user)return;
    const payload={entry_type:$("entryType").value,entry_date:$("entryDate").value,description:$("description").value.trim(),amount:Number($("amount").value)};
    if(!payload.description||!payload.amount||payload.amount<=0){message("entryMessage","Isi keterangan dan jumlah yang valid.");return;}
    const btn=e.submitter;btn.disabled=true;
    try{const {error}=await client.from("business_entries").insert(payload);if(error)throw error;
      $("entryForm").reset();$("entryDate").value=dateNow;message("entryMessage","Data berhasil disimpan.",true);await loadEntries();
    }catch(err){message("entryMessage",err.message||"Gagal menyimpan data.");}finally{btn.disabled=false;}
  });
  $("allRows").addEventListener("click",async e=>{
    const b=e.target.closest(".delete-btn");if(!b)return;
    if(!confirm("Hapus catatan ini?"))return;
    const {error}=await client.from("business_entries").delete().eq("id",b.dataset.id);
    if(error){alert(error.message);return;} await loadEntries();
  });
  $("refreshBtn").onclick=()=>loadEntries().catch(e=>alert(e.message));
  $("logoutBtn").onclick=async()=>{if(client)await client.auth.signOut();user=null;entries=[];showAuth();};
  document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>go(b.dataset.page));
  document.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>go(b.dataset.goto));
  function go(page){
    ["dashboard","entries","analysis","reports"].forEach(p=>$(p+"Page").classList.toggle("hidden",p!==page));
    document.querySelectorAll(".nav").forEach(n=>n.classList.toggle("active",n.dataset.page===page));
    $("pageTitle").textContent=({dashboard:"Dashboard",entries:"Data Keuangan",analysis:"Analisis Keuangan",reports:"Laporan"})[page];
  }
  $("csvBtn").onclick=()=>{
    const header=["Tanggal","Keterangan","Kategori","Jumlah"];
    const lines=entries.map(x=>[x.entry_date,x.description,labels[x.entry_type],x.amount].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(","));
    const blob=new Blob([[header.join(","),...lines].join("\n")],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="laporan-finsight.csv";a.click();URL.revokeObjectURL(url);
  };
  async function init(){
    if(!client)return;
    const {data}=await client.auth.getSession();
    if(data.session){user=data.session.user;await loadProfile();try{await loadEntries();showApp();}catch(e){showAuth();message("authMessage",e.message);}}
  }
  init().catch(e=>message("authMessage",e.message));
})();