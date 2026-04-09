/* System.js - Core Logic SPA Definitivo con MOTORE AUDIT LOG, CHIUSURA CASSA, SCONTI EXTRA, ZERO-FRICTION MOVE E ZOOM ENGINE */

const fbConfig = {
    apiKey: "AIzaSyCrDuK7SWHdbzrJR-pNpxmRwGnZgV2Dd2Y",
    authDomain: "touch-welness-massage.firebaseapp.com",
    databaseURL: "https://touch-welness-massage-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "touch-welness-massage",
    storageBucket: "touch-welness-massage.firebasestorage.app"
};

if (!firebase.apps.length) firebase.initializeApp(fbConfig);

window.twStructId = localStorage.getItem("tw_structure_id");
let db = { app: {}, requests: {}, settings: {}, staff: [], servizi: [], chiusure: {} };
let globalCustomers = [];
let tempSelectedServiceId = null;
window.currentOpenedCustomerId = null;

window.pendingSecurityAction = null;
window.allUsersData = {};

if (window.twStructId) {
    firebase.database().ref('MASTER_ADMIN_DB/users').on('value', snap => {
        window.allUsersData = snap.val() || {};
        const authSelect = document.getElementById('authOperatorSelect');
        if(authSelect) {
            const prevVal = authSelect.value;
            authSelect.innerHTML = '<option value="">-- Chi sta eseguendo l\'operazione? --</option>';
            Object.values(window.allUsersData).forEach(u => {
                if(u.structureId === window.twStructId) {
                    authSelect.innerHTML += `<option value="${u.nick}">${u.name} ${u.surname || ''} (${u.nick})</option>`;
                }
            });
            authSelect.value = prevVal;
        }
    });

    const dbRefLocal = firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId);
    
    dbRefLocal.on('value', snap => {
        const val = snap.val() || {};
        db.app = val.app || {};
        db.requests = val.requests || {}; 
        db.settings = val.settings || {};
        db.chiusure = val.chiusure || {}; 
        
        db.staff = Array.isArray(val.staff) ? val.staff : Object.values(val.staff || {});
        let rawServ = val.servizi;
        if(Array.isArray(rawServ)) db.servizi = rawServ;
        else if(rawServ && typeof rawServ === 'object') db.servizi = Object.values(rawServ);
        else db.servizi = [];
        
        if(typeof window.render === 'function') window.render();
    });

    firebase.database().ref('MASTER_ADMIN_DB/global_customers').on('value', snap => {
        globalCustomers = Object.entries(snap.val() || {}).map(([k, v]) => ({ id: k, ...v }));
        if(document.getElementById('crmView') && document.getElementById('crmView').style.display !== 'none') {
            if(typeof window.sysRenderLocalCRM === 'function') window.sysRenderLocalCRM();
        }
    });
}

window.addEventListener('DOMContentLoaded', () => {
    const privacyBoxes = document.querySelectorAll('.privacy-box');
    if(privacyBoxes.length > 1) { for(let i=1; i<privacyBoxes.length; i++) privacyBoxes[i].remove(); }

    if(document.getElementById("mainDate")) {
        const d = new Date();
        document.getElementById("mainDate").value = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        if(typeof window.render === 'function') window.render(); 
    }
});

window.isDayClosed = function(dateStr) {
    return db.chiusure && db.chiusure[dateStr] && db.chiusure[dateStr].closed === true;
};

window.sysApplyAgendaUI = function() {
    const uiSettings = (db.settings && db.settings.agenda_ui) ? db.settings.agenda_ui : {};
    document.querySelectorAll('[data-toggle]').forEach(el => {
        const key = el.getAttribute('data-toggle');
        const isVisible = uiSettings[key] !== false; 
        if(isVisible) { el.classList.remove('hidden-by-settings'); } 
        else { el.classList.add('hidden-by-settings'); }
    });
};

window.sysChangeDate = function(offset) {
    const picker = document.getElementById("mainDate");
    if(picker && picker.value) {
        const d = new Date(picker.value); d.setDate(d.getDate() + offset);
        picker.value = d.toISOString().split('T')[0];
        window.render();
    }
}

window.showToast = function(msg) { 
    const x = document.getElementById("toastBlue"); 
    if(x) { document.getElementById("toastMsg").innerText = msg; x.className = "show"; setTimeout(() => x.className = x.className.replace("show", ""), 3000); } 
}

window.closeSidebar = function(e, force = false) { 
    if(force || !e || (!e.target.closest('.sidebar') && !e.target.closest('.slot') && !e.target.closest('.modal-box') && !e.target.closest('.btn-quick-eseg'))) {
        const sf = document.getElementById('sideForm');
        if(sf) { sf.classList.remove('active'); sf.classList.remove('request-mode'); }
    }
}

window.sysCheckCustomerInput = function() {
    const val = document.getElementById('aCog').value.toLowerCase().trim();
    const suggBox = document.getElementById('cogSuggestions');
    if(val.length >= 3) {
        const matches = globalCustomers.filter(c => c.nome && c.nome.toLowerCase().includes(val));
        if(matches.length > 0) {
            suggBox.innerHTML = matches.map(c => `<div class="auto-item" onclick="sysSelectCustomer('${c.nome.replace(/'/g, "\\'")}', '${c.tel||''}', '${c.dataNascita||''}')"><div><b>${c.nome}</b><br><span style="color:var(--text-muted)">${c.tel ? c.tel : 'N.D.'}</span></div><i class="material-icons-round" style="color:var(--accent);">add</i></div>`).join('');
            suggBox.style.display = 'block';
        } else suggBox.style.display = 'none';
    } else suggBox.style.display = 'none';
}
window.sysSelectCustomer = function(nome, tel, dob) { document.getElementById('aCog').value = nome; document.getElementById('aTel').value = tel; if(document.getElementById('aDataNascita')) document.getElementById('aDataNascita').value = dob; document.getElementById('cogSuggestions').style.display = 'none'; }
document.addEventListener('click', e => { if(e.target.id !== 'aCog' && document.getElementById('cogSuggestions')) document.getElementById('cogSuggestions').style.display = 'none'; });

window.sysToggleLocalCRM = function() {
    const crm = document.getElementById('crmView');
    if(!crm) { window.location.href = 'index.html?view=crm'; return; }
    const grid = document.getElementById('mainGrid');
    const dateCtrl = document.getElementById('mainDateControls');
    if(crm.style.display === 'none') {
        if(grid) grid.style.display = 'none'; 
        if(dateCtrl) dateCtrl.style.display = 'none';
        crm.style.display = 'flex'; sysRenderLocalCRM();
    } else {
        crm.style.display = 'none'; 
        if(grid) grid.style.display = 'flex'; 
        if(dateCtrl) dateCtrl.style.display = 'flex';
    }
};

window.sysRenderLocalCRM = function() {
    const tbody = document.getElementById('localCRMTableBody'); if(!tbody) return;
    const query = (document.getElementById('searchLocalCRM').value || '').toLowerCase();
    const sid = window.twStructId;
    let structClients = []; let namesInStruct = new Set();
    for(let d in db.app) { let dayApps = Array.isArray(db.app[d]) ? db.app[d] : Object.values(db.app[d]); dayApps.forEach(a => { if(a && a.cog) namesInStruct.add(a.cog.toLowerCase().trim()); }); }
    globalCustomers.forEach(c => {
        if(c.structId === sid || namesInStruct.has((c.nome||'').toLowerCase().trim())) {
            if(!query || (c.nome||'').toLowerCase().includes(query) || (c.tel||'').includes(query)) structClients.push(c);
        }
    });
    structClients.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    tbody.innerHTML = "";
    if(structClients.length === 0) { tbody.innerHTML = "<tr><td colspan='5' style='text-align:center; padding:20px; color:var(--text-muted)'>Nessun cliente registrato.</td></tr>"; return; }
    structClients.forEach(c => {
        const hasPrivacy = c.docs && Object.keys(c.docs).length > 0;
        const dotColor = hasPrivacy ? 'var(--green)' : 'var(--red)'; const dotTitle = hasPrivacy ? 'Privacy Ok' : 'Manca Privacy';
        const dateStr = c.dataNascita ? c.dataNascita.split('-').reverse().join('/') : 'N.D.';
        const safeName = (c.nome || 'N.D.').replace(/'/g, "\\'");
        tbody.innerHTML += `<tr class="clickable" onclick="sysOpenCustomerProfile(event, '${safeName}')">
                <td style="text-align:center"><div style="width:14px; height:14px; border-radius:50%; background:${dotColor}; margin:0 auto; box-shadow:0 0 5px ${dotColor}" title="${dotTitle}"></div></td>
                <td><b style="color:var(--text-main); text-transform:uppercase; font-size:14px;">${c.nome}</b></td>
                <td>${c.tel || 'N.D.'}</td>
                <td style="color:var(--text-muted); font-size:13px;">${dateStr}</td>
                <td style="text-align:right"><button class="btn-action btn-sm btn-outline">APRI</button></td>
            </tr>`;
    });
};

window.sysOpenProfileTab = function(tabName) {
    document.querySelectorAll('#customerProfileModal .tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('#customerProfileModal .tab-btn').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + tabName).classList.add('active');
    event.currentTarget.classList.add('active');
};

window.sysOpenCustomerProfile = function(e, name) {
    e.stopPropagation(); if(!name) return;
    let custId = null; let custData = { tel: 'N.D.', dataNascita: 'N.D.', note: '', docs: {} };
    const target = globalCustomers.find(c => c.nome && c.nome.toLowerCase() === name.toLowerCase());
    if(target) { custId = target.id; custData = target; }
    document.getElementById('cp_nome').innerText = name.toUpperCase(); document.getElementById('cp_tel').innerText = custData.tel || 'N.D.'; document.getElementById('cp_dob').innerText = custData.dataNascita ? custData.dataNascita.split('-').reverse().join('/') : 'N.D.'; document.getElementById('cp_note').value = custData.note || '';
    let history = []; let totalSpent = 0;
    for(let d in db.app) {
        let dayApps = Array.isArray(db.app[d]) ? db.app[d] : Object.values(db.app[d]);
        dayApps.forEach(a => {
            if(a && a.cog && a.cog.toLowerCase() === name.toLowerCase()) {
                let price = parseFloat(a.price) || parseFloat(a.prezzo) || 0;
                if(price === 0 && a.serv) { const srv = db.servizi.find(s => a.serv.includes(s.nome)); if(srv && srv.prezzo) price = parseFloat(srv.prezzo); }
                if(a.pagato) totalSpent += price;
                history.push({ date: d, struct: "Questa SPA", serv: a.serv||'-', op: a.op||'-', price: price, pagato: a.pagato });
            }
        });
    }
    document.getElementById('cp_spent').innerText = totalSpent.toFixed(2) + ' €';
    history.sort((a,b) => b.date.localeCompare(a.date));
    const hBody = document.getElementById('cp_history');
    hBody.innerHTML = history.map(h => { const badge = h.pagato ? `<span style="color:var(--green); font-size:10px; font-weight:bold">PAGATO</span>` : `<span style="color:var(--red); font-size:10px; font-weight:bold">DA PAGARE</span>`; return `<tr><td>${h.date.split('-').reverse().join('/')}</td><td><b>${h.struct}</b></td><td>${h.serv} <br><span style="font-size:11px; color:var(--text-muted)">Op: ${h.op}</span></td><td style="text-align:right"><b>${h.price.toFixed(2)}€</b> <br>${badge}</td></tr>`; }).join('');
    if(history.length===0) hBody.innerHTML = "<tr><td colspan='4' style='text-align:center; padding:15px; color:var(--text-muted)'>Nessun trattamento in questa SPA.</td></tr>";

    const docsTable = document.getElementById('cp_docs_table');
    if(docsTable) {
        docsTable.innerHTML = "";
        if(custData.docs && Object.keys(custData.docs).length > 0) {
            Object.entries(custData.docs).forEach(([docId, doc]) => { docsTable.innerHTML += `<tr><td>${doc.dataInserimento || '-'}</td><td><b>${doc.nomeDoc || 'Documento'}</b></td><td style="text-align:right"><a href="${doc.link}" target="_blank" class="btn-action btn-sm btn-outline" style="background:rgba(16,185,129,0.1); color:var(--green); border-color:var(--green);"><i class="material-icons-round">picture_as_pdf</i> VEDI PDF</a></td></tr>`; });
        } else { docsTable.innerHTML = "<tr><td colspan='3' style='text-align:center; padding:20px; color:var(--text-muted)'>Nessun documento firmato o caricato per questo cliente.</td></tr>"; }
    }
    window.currentOpenedCustomerId = custId; document.getElementById('customerProfileModal').style.display = 'flex';
    sysOpenProfileTab('history'); 
};

window.sysSaveCustomerNote = function() {
    const note = document.getElementById('cp_note').value;
    if(window.currentOpenedCustomerId) { firebase.database().ref('MASTER_ADMIN_DB/global_customers/' + window.currentOpenedCustomerId).update({ note: note }); showToast("Nota aggiornata nel CRM!"); }
};

// ==========================================
// MODULO GESTIONE SCONTO
// ==========================================
window.sysSetDiscountType = function(type) {
    document.getElementById('aDiscountType').value = type;
    document.getElementById('btnScontoPerc').style.background = type === 'perc' ? 'var(--accent)' : 'transparent';
    document.getElementById('btnScontoPerc').style.color = type === 'perc' ? '#0f172a' : 'var(--text-main)';
    document.getElementById('btnScontoEuro').style.background = type === 'euro' ? 'var(--accent)' : 'transparent';
    document.getElementById('btnScontoEuro').style.color = type === 'euro' ? '#0f172a' : 'var(--text-main)';
    sysCalculatePrice();
}

window.sysCalculatePrice = function() {
    const base = parseFloat(document.getElementById('aBasePrice').value) || 0;
    const type = document.getElementById('aDiscountType').value || 'euro';
    const val = parseFloat(document.getElementById('discountValue').value) || 0;
    
    let finalPrice = base;
    if (val > 0) {
        if(type === 'euro') {
            finalPrice = base - val;
        } else if(type === 'perc') {
            finalPrice = base - (base * (val / 100));
        }
    }
    
    if(finalPrice < 0) finalPrice = 0;
    document.getElementById('aPrice').value = finalPrice.toFixed(2);
    sysRenderServiceBox(); 
}

window.sysRemoveDiscount = function(silent = false) {
    const mod = document.getElementById('discountModule');
    const btn = document.getElementById('btnShowDiscount');
    if(mod) mod.style.display = 'none';
    if(btn) btn.style.display = 'block';
    
    const valInput = document.getElementById('discountValue');
    if(valInput) valInput.value = '';
    
    sysSetDiscountType('euro'); 
}

window.sysRenderServiceBox = function() {
    const area = document.getElementById('serviceRenderArea'); 
    const sName = document.getElementById('aServ').value;
    
    if(sName) { 
        const baseP = parseFloat(document.getElementById('aBasePrice').value) || 0;
        const finalP = parseFloat(document.getElementById('aPrice').value) || 0;
        const dur = document.getElementById('aDur').value || 30;
        
        let priceHtml = ``;
        if(finalP < baseP) {
            priceHtml = `<span style="text-decoration:line-through; opacity:0.6; margin-right:6px;">${baseP.toFixed(2)}€</span><span style="color:var(--gold); font-weight:900; font-size:14px;">${finalP.toFixed(2)} €</span>`;
        } else {
            priceHtml = `<span style="font-weight:900; font-size:14px;">${finalP.toFixed(2)} €</span>`;
        }
        
        area.innerHTML = `<div class="selected-service-badge">
                            <div class="info">
                                <b>${sName}</b>
                                <span>${dur} min | ${priceHtml}</span>
                            </div>
                            <div class="icon-del" onclick="sysExecuteRemoveService()">
                                <i class="material-icons-round" style="font-size:14px;">close</i>
                            </div>
                          </div>`; 
    } 
    else { 
        area.innerHTML = `<button class="btn-add-service" onclick="sysOpenServiceSelector()"><i class="material-icons-round" style="color:var(--accent); font-size:18px;">add_circle</i> AGGIUNGI SERVIZIO</button>`; 
    }
}

window.sysFilterServices = function() { 
    const val = document.getElementById('searchServiceInput').value.toLowerCase(); 
    document.querySelectorAll('.serv-item').forEach(el => { 
        const name = el.getAttribute('data-name') || '';
        el.style.display = name.includes(val) ? 'flex' : 'none'; 
    }); 
}

window.sysOpenServiceSelector = function() {
    const listUI = document.getElementById('serviziUIList'); 
    listUI.innerHTML = ""; document.getElementById('searchServiceInput').value = ""; 
    let servList = db.servizi || []; servList = servList.filter(s => s && s.nome);
    if(servList.length === 0) { listUI.innerHTML = "<div style='text-align:center; padding:20px; color:var(--text-muted); font-size:12px'>Nessun servizio abilitato in questa Struttura.</div>"; } 
    else {
        servList.forEach((s, index) => {
            const sId = s.id || ('SV_TEMP_' + index); s.id = sId;
            const div = document.createElement('div'); div.className = 'serv-item'; div.id = 'srvUI_' + sId; div.setAttribute('data-name', s.nome.toLowerCase());
            div.innerHTML = `<i class="material-icons-round" style="color:var(--text-muted); font-size:18px;">spa</i><div class="serv-info"><b>${s.nome}</b><span style="color:var(--accent); margin-left:10px;">${s.durata || 30} min - ${parseFloat(s.prezzo || 0).toFixed(2)} €</span></div>`;
            div.onclick = function() { window.sysTempSelectService(sId); }; listUI.appendChild(div);
        });
    }
    tempSelectedServiceId = null; document.getElementById('serviceSelectModal').style.display = 'flex';
}

window.sysTempSelectService = function(id) { 
    document.querySelectorAll('.serv-item').forEach(x => x.classList.remove('active')); 
    const el = document.getElementById('srvUI_' + id); if(el) el.classList.add('active'); 
    const s = db.servizi.find(x => x.id === id); if(s) { tempSelectedServiceId = { nome: s.nome, dur: s.durata, price: s.prezzo }; }
}

window.sysConfirmServiceSelection = function() { 
    if(tempSelectedServiceId) { 
        document.getElementById('aServ').value = tempSelectedServiceId.nome; 
        document.getElementById('aDur').value = tempSelectedServiceId.dur; 
        
        document.getElementById('aBasePrice').value = tempSelectedServiceId.price;
        sysCalculatePrice(); 
        
        document.getElementById('serviceSelectModal').style.display = 'none'; 
    } else { 
        showToast("Seleziona un trattamento prima di confermare."); 
    } 
}

window.sysExecuteRemoveService = function() { 
    document.getElementById('aServ').value = ""; 
    document.getElementById('aDur').value = "30"; 
    document.getElementById('aPrice').value = "0"; 
    document.getElementById('aBasePrice').value = "0"; 
    sysRemoveDiscount(true);
}


// ==========================================
// APERTURA MODULO BARRA LATERALE
// ==========================================

window.sysOpenSlot = function(ora, cab) {
    if (document.getElementById('sideForm').classList.contains('active')) { 
        document.getElementById("aOra").value = ora; 
        document.getElementById("aCab").value = cab; 
        showToast(`Orario aggiornato alle ${ora}`); 
        return; 
    }
    
    sysApplyAgendaUI();

    document.getElementById('sideForm').classList.remove('request-mode'); 
    document.getElementById("sidebarTitle").innerText = "Nuovo Appuntamento"; 
    document.getElementById("sidebarTitle").style.color = "var(--gold)";
    
    document.getElementById("mId").value = ""; 
    document.getElementById("mReqId").value = ""; 
    
    const cd = document.getElementById("mainDate").value; 
    document.getElementById("aDate").value = cd; 
    document.getElementById("mOldDate").value = cd; 
    document.getElementById("aOra").value = ora; 
    document.getElementById("aCab").value = cab;
    
    ['aCam', 'aCog', 'aTel', 'aDataNascita', 'aOp', 'aNote'].forEach(id => { 
        const el=document.getElementById(id); 
        if(el) el.value = ""; 
    });
    
    document.getElementById('aServ').value = ""; 
    document.getElementById('aDur').value = "30"; 
    document.getElementById('aPrice').value = "0"; 
    document.getElementById('aBasePrice').value = "0"; 
    sysRemoveDiscount(true);
    
    if(document.getElementById("aPatologie")) document.getElementById("aPatologie").value = "";
    if(document.getElementById("patologieWrapper")) { 
        document.getElementById("patologieWrapper").style.display = "none"; 
        document.getElementById("btnShowPatologie").style.display = "block"; 
    }

    if(document.getElementById("aEseguito")) document.getElementById("aEseguito").checked = false;
    if(document.getElementById("uiPrivacyBox")) document.getElementById("uiPrivacyBox").style.display = "block";
    
    document.getElementById("btnSaveAppStandard").style.display = "flex"; 
    document.getElementById("editActionButtons").style.display = "none"; 
    document.getElementById("reqActionButtons").style.display = "none";
    
    document.getElementById('sideForm').classList.add('active');
}

window.sysOpenEdit = function(id) {
    const d = document.getElementById("mainDate").value; 
    let apps = Array.isArray(db.app[d]) ? db.app[d] : Object.values(db.app[d]||{});
    const app = apps.find(x => x && x.id === id); 
    if(!app) return;
    
    sysApplyAgendaUI();

    document.getElementById('sideForm').classList.remove('request-mode'); 
    document.getElementById("sidebarTitle").innerText = "Modifica Appuntamento"; 
    document.getElementById("sidebarTitle").style.color = "var(--gold)";
    
    document.getElementById("mId").value = app.id; 
    document.getElementById("mReqId").value = ""; 
    document.getElementById("aDate").value = d; 
    document.getElementById("mOldDate").value = d;
    document.getElementById("aOra").value = app.ora; 
    document.getElementById("aCab").value = app.cab;
    document.getElementById("aCam").value = app.cam || "";
    document.getElementById("aCog").value = app.cog || ""; 
    document.getElementById("aTel").value = app.tel || "";
    
    if(document.getElementById("aDataNascita")) document.getElementById("aDataNascita").value = app.dataNascita || "";
    document.getElementById("aOp").value = app.op || ""; 
    document.getElementById("aNote").value = app.note || ""; 
    
    if(document.getElementById("aEseguito")) document.getElementById("aEseguito").checked = app.eseguito === true;
    
    if(document.getElementById("aPatologie")) document.getElementById("aPatologie").value = app.patologie || "";
    if(document.getElementById("patologieWrapper")) {
        if(app.patologie && app.patologie.trim() !== "") { 
            document.getElementById("patologieWrapper").style.display = "block"; 
            document.getElementById("btnShowPatologie").style.display = "none"; 
        } else { 
            document.getElementById("patologieWrapper").style.display = "none"; 
            document.getElementById("btnShowPatologie").style.display = "block"; 
        }
    }

    if(document.getElementById("uiPrivacyBox")) document.getElementById("uiPrivacyBox").style.display = "block";
    
    if(app.serv) { 
        document.getElementById('aServ').value = app.serv; 
        document.getElementById('aDur').value = app.dur || 30; 
        
        const bPrice = app.basePrice !== undefined ? app.basePrice : (app.price || 0);
        document.getElementById('aBasePrice').value = bPrice;
        document.getElementById('aPrice').value = app.price || 0;
        
        if(app.discountValue > 0) {
            document.getElementById('discountModule').style.display = 'block';
            document.getElementById('btnShowDiscount').style.display = 'none';
            document.getElementById('discountValue').value = app.discountValue;
            
            document.getElementById('aDiscountType').value = app.discountType || 'euro';
            document.getElementById('btnScontoPerc').style.background = app.discountType === 'perc' ? 'var(--accent)' : 'transparent';
            document.getElementById('btnScontoPerc').style.color = app.discountType === 'perc' ? '#0f172a' : 'var(--text-main)';
            document.getElementById('btnScontoEuro').style.background = app.discountType === 'euro' ? 'var(--accent)' : 'transparent';
            document.getElementById('btnScontoEuro').style.color = app.discountType === 'euro' ? '#0f172a' : 'var(--text-main)';
        } else {
            sysRemoveDiscount(true);
        }
    } else { 
        document.getElementById('aServ').value = ""; 
        sysRemoveDiscount(true);
    }
    
    sysRenderServiceBox(); 
    
    document.getElementById("btnSaveAppStandard").style.display = "flex"; 
    document.getElementById("editActionButtons").style.display = "flex"; 
    document.getElementById("reqActionButtons").style.display = "none";
    
    document.getElementById('sideForm').classList.add('active');
}

window.sysOpenRequestSidebar = function(reqId) {
    const d = document.getElementById("mainDate").value; 
    let reqs = Array.isArray(db.requests[d]) ? db.requests[d] : Object.values(db.requests[d]||{}); 
    const req = reqs.find(x => x && x.id === reqId); 
    if(!req) return;
    
    sysApplyAgendaUI();

    document.getElementById('sideForm').classList.add('request-mode'); 
    document.getElementById("sidebarTitle").innerText = "GESTISCI RICHIESTA"; 
    document.getElementById("sidebarTitle").style.color = "var(--purple)";
    
    document.getElementById("mId").value = ""; 
    document.getElementById("mReqId").value = req.id; 
    document.getElementById("reqConfOldOra").value = req.ora; 
    document.getElementById("aDate").value = d; 
    document.getElementById("mOldDate").value = d; 
    document.getElementById("aOra").value = req.ora; 
    document.getElementById("aCab").value = req.cab;
    document.getElementById("aCam").value = req.cam || "";
    document.getElementById("aCog").value = req.cog || ""; 
    document.getElementById("aTel").value = req.tel || ""; 
    if(document.getElementById("aDataNascita")) document.getElementById("aDataNascita").value = req.dataNascita || "";
    document.getElementById("aOp").value = ""; 
    document.getElementById("aNote").value = req.note || ""; 
    
    if(document.getElementById("aPatologie")) document.getElementById("aPatologie").value = "";
    if(document.getElementById("patologieWrapper")) { 
        document.getElementById("patologieWrapper").style.display = "none"; 
        document.getElementById("btnShowPatologie").style.display = "block"; 
    }

    if(document.getElementById("uiPrivacyBox")) document.getElementById("uiPrivacyBox").style.display = "none";
    
    if(req.serv) { 
        document.getElementById('aServ').value = req.serv; 
        document.getElementById('aDur').value = req.dur || 30; 
        document.getElementById('aBasePrice').value = req.price || 0;
        document.getElementById('aPrice').value = req.price || 0;
        sysRemoveDiscount(true);
    } else { 
        document.getElementById('aServ').value = ""; 
    }
    
    sysRenderServiceBox(); 
    
    document.getElementById("btnSaveAppStandard").style.display = "none"; 
    document.getElementById("editActionButtons").style.display = "none"; 
    document.getElementById("reqActionButtons").style.display = "flex";
    
    document.getElementById('sideForm').classList.add('active');
}


// ==========================================
// AZIONI DI SALVATAGGIO E OVERRIDE
// ==========================================
window.sysSaveApp = function() {
    const selDate = document.getElementById("aDate").value; const oldDate = document.getElementById("mOldDate").value;
    
    if(window.isDayClosed(selDate) || (oldDate && window.isDayClosed(oldDate))) {
        return showToast("⛔ GIORNATA CHIUSA: Impossibile aggiungere o modificare in questa data.");
    }

    const id = document.getElementById("mId").value; 
    const sName = document.getElementById('aServ').value;
    if(!selDate || !sName) return showToast("Mancano dati fondamentali (Data/Servizio)!");
    
    const nCog = document.getElementById('aCog').value.trim(); 
    const nTel = document.getElementById('aTel') ? document.getElementById('aTel').value.trim() : ""; 
    const nDataNascita = document.getElementById('aDataNascita') ? document.getElementById('aDataNascita').value : "";
    const nCam = document.getElementById('aCam') ? document.getElementById('aCam').value : "";
    
    if(nCog) { const ex = globalCustomers.find(c => c.nome && c.nome.toLowerCase() === nCog.toLowerCase()); if(!ex) { firebase.database().ref('MASTER_ADMIN_DB/global_customers').push({ nome: nCog, tel: nTel, dataNascita: nDataNascita, structId: window.twStructId, created_at: new Date().toISOString() }); } }
    
    const tEseg = document.getElementById("aEseguito") ? document.getElementById("aEseguito").checked : false; 
    const pPatologie = document.getElementById("aPatologie") ? document.getElementById("aPatologie").value.trim() : "";
    
    let previousPagato = false;
    if(id && oldDate) {
        let oldAppsCheck = Array.isArray(db.app[oldDate]) ? db.app[oldDate] : Object.values(db.app[oldDate]||{});
        let existA = oldAppsCheck.find(x => x && x.id === id);
        if(existA) previousPagato = existA.pagato === true;
    }
    
    const opVal = document.getElementById("aOp") ? document.getElementById("aOp").value : "";
    const noteVal = document.getElementById("aNote") ? document.getElementById("aNote").value : "";
    
    const basePrice = parseFloat(document.getElementById("aBasePrice").value) || 0;
    const finalPrice = parseFloat(document.getElementById("aPrice").value) || 0;
    const dType = document.getElementById('aDiscountType').value;
    const dVal = parseFloat(document.getElementById('discountValue').value) || 0;

    const obj = { 
        id: id || "APP"+Date.now(), 
        ora: document.getElementById("aOra").value, 
        cab: document.getElementById("aCab").value, 
        cam: nCam, cog: nCog, tel: nTel, dataNascita: nDataNascita, 
        serv: sName, dur: parseInt(document.getElementById("aDur").value) || 30, 
        price: finalPrice, basePrice: basePrice, discountType: dType, discountValue: dVal,
        op: opVal, note: noteVal, patologie: pPatologie, eseguito: tEseg, pagato: previousPagato 
    };
    
    const maxDiscountAllowed = parseFloat(db.settings.max_discount_euro) || 0;
    const discountAmount = basePrice - finalPrice;

    let oldPrice = basePrice;
    if (id && oldDate) {
        let oldAppsCheck = Array.isArray(db.app[oldDate]) ? db.app[oldDate] : Object.values(db.app[oldDate]||{});
        let existA = oldAppsCheck.find(x => x && x.id === id);
        if (existA) oldPrice = parseFloat(existA.price || existA.basePrice || 0);
    }

    if (basePrice > 0 && discountAmount > maxDiscountAllowed && finalPrice < oldPrice) {
        window.pendingSecurityAction = { 
            type: 'OVERRIDE_SCONTO', 
            appObj: obj, selDate: selDate, oldDate: oldDate,
            basePrice: basePrice, finalPrice: finalPrice
        };
        
        document.getElementById('authActionIcon').innerText = 'local_offer';
        document.getElementById('authActionIcon').style.color = 'var(--gold)';
        document.getElementById('authActionTitle').innerText = 'AUTORIZZAZIONE SCONTO EXTRA';
        document.getElementById('authActionTitle').style.color = 'var(--gold)';
        document.getElementById('authReasonInput').style.display = 'block';
        document.getElementById('authReasonInput').placeholder = `Motivo per lo sconto di ${discountAmount.toFixed(2)}€...`;
        document.getElementById('authReasonInput').value = '';
        document.getElementById('authOperatorSelect').value = '';
        document.getElementById('authPasswordInput').value = '';
        document.getElementById('authActionBtn').style.background = 'var(--gold)';
        document.getElementById('authActionBtn').innerText = 'AUTORIZZA E SALVA';
        
        document.getElementById('actionAuthModal').style.display = 'flex';
        return; 
    }

    sysFinalizeSaveApp(obj, selDate, oldDate);
}

window.sysFinalizeSaveApp = function(obj, selDate, oldDate) {
    const dbRefLocal = firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId);
    
    if(obj.id && oldDate && oldDate !== selDate) { 
        let oldApps = Array.isArray(db.app[oldDate]) ? db.app[oldDate] : Object.values(db.app[oldDate]||{}); 
        oldApps = oldApps.filter(x => x && x.id !== obj.id); 
        db.app[oldDate] = oldApps; // Aggiornamento aggressivo locale
        dbRefLocal.child('app').child(oldDate).set(oldApps); 
    }
    
    let apps = Array.isArray(db.app[selDate]) ? db.app[selDate] : Object.values(db.app[selDate]||{});
    if(obj.id && oldDate === selDate) { 
        const idx = apps.findIndex(x => x && x.id === obj.id); 
        if(idx > -1) { 
            obj.pagato = apps[idx].pagato; // Allinea per sicurezza Statistiche
            obj.fromReception = apps[idx].fromReception; 
            obj.reqId = apps[idx].reqId; 
            if(apps[idx].privacySigned) obj.privacySigned = apps[idx].privacySigned; 
            if(apps[idx].driveLink) obj.driveLink = apps[idx].driveLink; 
            apps[idx] = obj; 
        } else apps.push(obj); 
    } else apps.push(obj); 
    
    db.app[selDate] = apps; // Sincronizzazione locale immediata
    window.render(); // Re-render immediato dell'UI senza attendere il database

    dbRefLocal.child('app').child(selDate).set(apps).then(() => { 
        closeSidebar(null, true); 
        showToast("Agenda Salvata!"); 
        if(selDate !== document.getElementById("mainDate").value) { 
            document.getElementById("mainDate").value = selDate; 
            window.render(); 
        } 
    });
}

// ==== GESTIONE SPOSTAMENTI RAPIDI ZERO-FRICTION (DRAG & DROP) ====

window.sysDragStart = function(e, appId) { e.dataTransfer.setData("text/plain", appId); e.target.classList.add('dragging'); }
window.sysAllowDrop = function(e) { e.preventDefault(); if(e.target.classList.contains('slot') && !e.target.querySelector('.app-busy')) { e.target.classList.add('drag-over'); } }
window.sysDragLeave = function(e) { e.target.classList.remove('drag-over'); }
window.sysDrop = function(e) { e.preventDefault(); e.target.classList.remove('drag-over'); const appId = e.dataTransfer.getData("text/plain"); const dropZone = e.target.closest('.slot'); if(!dropZone || dropZone.querySelector('.app-busy')) return; sysMoveAppointment(appId, dropZone.getAttribute('data-ora'), dropZone.getAttribute('data-cab')); }

window.sysMoveAppointment = function(appId, newOra, newCab) {
    const d = document.getElementById("mainDate").value; if(!d || !window.twStructId) return;
    if(window.isDayClosed(d)) return showToast("⛔ GIORNATA CHIUSA: Impossibile spostare appuntamenti.");

    firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId + '/app/' + d).once('value').then(snap => {
        let apps = snap.val() || []; if(!Array.isArray(apps)) apps = Object.values(apps);
        const idx = apps.findIndex(x => x && x.id === appId);
        if(idx > -1) {
            if(apps[idx].ora === newOra && String(apps[idx].cab) === String(newCab)) { window.render(); return; }
            const startMin = tToM(newOra); const appDur = parseInt(apps[idx].dur) || 30; const endMin = startMin + appDur;
            let collision = apps.some(a => { if(!a || a.id === appId || parseInt(a.cab) !== parseInt(newCab)) return false; const aStart = tToM(a.ora); const aEnd = aStart + (parseInt(a.dur) || 30); return (startMin < aEnd && endMin > aStart); });
            if(collision) { showToast("Attenzione: Orario Occupato!"); window.render(); return; }
            
            const appToMove = apps[idx];
            const oldOra = appToMove.ora;
            appToMove.ora = newOra; appToMove.cab = newCab;
            
            // Reattività visiva immediata
            if(!db.app[d]) db.app[d] = apps; else db.app[d] = apps;
            window.render();

            firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId + '/app/' + d).set(apps).then(() => { 
                showToast("Spostato Istantaneamente!"); 
                const operatorName = localStorage.getItem("tw_user") || "Staff SPA";
                const priceStr = parseFloat(appToMove.price || 0).toFixed(2);
                const servDetail = `${appToMove.serv||'N.D.'} [${appToMove.dur||30} min - ${priceStr} €]`;
                sysPushAuditLog('SPOSTAMENTO RAPIDO', `Cliente: ${appToMove.cog||'N.D.'} | Servizio: ${servDetail} | Da ${oldOra} a ${newOra} | Cabina ${newCab}`, operatorName);
            });
        }
    });
}

// ==== AZIONE PROTETTA: ELIMINAZIONE ====
window.sysDelApp = function() { 
    const id = document.getElementById("mId").value; 
    const d = document.getElementById("mainDate").value; 
    if(window.isDayClosed(d)) return showToast("⛔ GIORNATA CHIUSA: Impossibile eliminare.");

    let apps = Array.isArray(db.app[d]) ? db.app[d] : Object.values(db.app[d]||{}); 
    const appToDel = apps.find(x => x && x.id === id); 
    
    window.pendingSecurityAction = { type: 'DELETE_APP', appId: id, date: d, data: appToDel };
    
    document.getElementById('authActionIcon').innerText = 'delete_forever';
    document.getElementById('authActionIcon').style.color = 'var(--red)';
    document.getElementById('authActionTitle').innerText = 'CANCELLAZIONE APPUNTAMENTO';
    document.getElementById('authActionTitle').style.color = 'var(--red)';
    document.getElementById('authReasonInput').style.display = 'block';
    document.getElementById('authReasonInput').value = '';
    document.getElementById('authOperatorSelect').value = '';
    document.getElementById('authPasswordInput').value = '';
    document.getElementById('authActionBtn').style.background = 'var(--red)';
    document.getElementById('authActionBtn').innerText = 'ELIMINA';
    
    document.getElementById('actionAuthModal').style.display = 'flex';
}

window.sysPromptRejectRequest = function() { 
    const reqId = document.getElementById("mReqId").value;
    const d = document.getElementById("mainDate").value; 
    if(window.isDayClosed(d)) return showToast("⛔ GIORNATA CHIUSA: Impossibile gestire richieste.");

    let reqs = Array.isArray(db.requests[d]) ? db.requests[d] : Object.values(db.requests[d]||{}); 
    const req = reqs.find(x => x && x.id === reqId);
    
    window.pendingSecurityAction = { type: 'REJECT_REQ', reqId: reqId, date: d, data: req };
    
    document.getElementById('authActionIcon').innerText = 'cancel';
    document.getElementById('authActionIcon').style.color = 'var(--red)';
    document.getElementById('authActionTitle').innerText = 'RIFIUTA RICHIESTA SPA';
    document.getElementById('authActionTitle').style.color = 'var(--red)';
    document.getElementById('authReasonInput').style.display = 'block';
    document.getElementById('authReasonInput').value = '';
    document.getElementById('authOperatorSelect').value = '';
    document.getElementById('authPasswordInput').value = '';
    document.getElementById('authActionBtn').style.background = 'var(--red)';
    document.getElementById('authActionBtn').innerText = 'RIFIUTA';
    
    document.getElementById('actionAuthModal').style.display = 'flex';
}

window.sysConfirmSecurityAction = function() {
    const action = window.pendingSecurityAction;
    if(!action) return;
    
    const motivo = document.getElementById('authReasonInput').value.trim();
    const userNick = document.getElementById('authOperatorSelect').value;
    const password = document.getElementById('authPasswordInput').value;
    
    if(!motivo) return showToast("Devi inserire un Motivo obbligatorio!");
    if(!userNick) return showToast("Seleziona chi sta eseguendo l'operazione!");
    if(!password) return showToast("Password obbligatoria!");
    
    const user = Object.values(window.allUsersData).find(u => u.nick === userNick && u.structureId === window.twStructId);
    if(!user || user.pass !== password) {
        return showToast("La password inserita è errata!");
    }
    
    const fullName = user.name + " " + (user.surname || "");
    
    if(action.type === 'OVERRIDE_SCONTO') {
        if(!user.permissions || user.permissions.auth_sconti !== true) {
            return showToast("Accesso Negato: L'Admin non ti ha autorizzato per sconti extra.");
        }
        document.getElementById('actionAuthModal').style.display = 'none';
        sysExecuteOverrideSconto(motivo, fullName, action);
        return;
    }

    document.getElementById('actionAuthModal').style.display = 'none';
    
    if(action.type === 'DELETE_APP') sysExecuteDeleteApp(motivo, fullName, action.appId, action.date);
    else if (action.type === 'REJECT_REQ') sysExecuteRejectReq(motivo, fullName, action.reqId, action.date);
}

window.sysPushAuditLog = function(action, details, operatorName) {
    if(!window.twStructId) return;
    const logEntry = {
        date: new Date().toLocaleString('it-IT'),
        timestamp: Date.now(),
        action: action,
        details: details,
        operator: operatorName
    };
    firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId + '/audit_logs').push(logEntry);
}

window.sysExecuteDeleteApp = function(motivo, operatorName, appId, d) {
    let apps = Array.isArray(db.app[d]) ? db.app[d] : Object.values(db.app[d]||{}); 
    const appToDel = apps.find(x => x && x.id === appId); 
    apps = apps.filter(x => x && x.id !== appId);
    
    const dbRefLocal = firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId); 
    let promises = [dbRefLocal.child('app').child(d).set(apps)];
    
    if(appToDel) { 
        appToDel.deleteReason = motivo; 
        appToDel.date = d; 
        appToDel.deletedAt = new Date().toLocaleString('it-IT'); 
        appToDel.deletedBy = operatorName; 
        promises.push(dbRefLocal.child('deleted_apps').push(appToDel)); 
        
        if(appToDel.fromReception && appToDel.reqId) { 
            promises.push(dbRefLocal.child('requests_log').child(appToDel.reqId).update({ type: 'deleted-after', msg: `CANCELLATA DALLA SPA. Motivo: ${motivo}`, date: new Date().toLocaleString('it-IT'), timestamp: Date.now() })); 
        }
        
        const priceStr = parseFloat(appToDel.price || 0).toFixed(2);
        const servDetail = `${appToDel.serv||'N.D.'} [${appToDel.dur||30} min - ${priceStr} €]`;
        sysPushAuditLog('CANCELLAZIONE', `Cliente: ${appToDel.cog||'N.D.'} | Servizio: ${servDetail} | Motivo: ${motivo}`, operatorName);
    } 
    Promise.all(promises).then(() => { 
        closeSidebar(null, true); showToast("Eliminato e Firmato."); 
        if(d === document.getElementById("mainDate").value) window.render();
    });
}

window.sysExecuteRejectReq = function(motivo, operatorName, reqId, d) {
    let reqs = Array.isArray(db.requests[d]) ? db.requests[d] : Object.values(db.requests[d]||{}); 
    const req = reqs.find(x => x && x.id === reqId); 
    if(!req) return; 
    req.status = 'rejected';
    
    const dbRefLocal = firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId);
    Promise.all([ 
        dbRefLocal.child('requests').child(d).set(reqs), 
        dbRefLocal.child('requests_log').child(reqId).update({ type: 'rejected', msg: `RIFIUTATA. Motivo: ${motivo}`, date: new Date().toLocaleString('it-IT'), timestamp: Date.now() }) 
    ]).then(() => { 
        closeSidebar(null, true); showToast("Richiesta Rifiutata."); 
        sysPushAuditLog('RIFIUTO RICHIESTA', `Cliente: ${req.cog||'N.D.'} | Motivo: ${motivo}`, operatorName);
    });
}

window.sysExecuteOverrideSconto = function(motivo, operatorName, action) {
    sysFinalizeSaveApp(action.appObj, action.selDate, action.oldDate);
    const bPrice = action.basePrice.toFixed(2);
    const fPrice = action.finalPrice.toFixed(2);
    const servDetail = `${action.appObj.serv} [Base: ${bPrice}€ -> Scontato a: ${fPrice}€]`;
    sysPushAuditLog('SCONTO EXTRA', `Cliente: ${action.appObj.cog||'N.D.'} | Servizio: ${servDetail} | Motivo: ${motivo}`, operatorName);
    showToast("Sconto Autorizzato e Salvato!");
}

window.sysAcceptRequest = function() {
    const d = document.getElementById("mainDate").value;
    if(window.isDayClosed(d)) return showToast("⛔ GIORNATA CHIUSA: Impossibile inserire richieste in questa data.");

    const reqId = document.getElementById('mReqId').value; const confOra = document.getElementById('aOra').value; const oldOra = document.getElementById('reqConfOldOra').value; const sName = document.getElementById('aServ').value;
    if(!sName) return showToast("Seleziona un Servizio!");
    let reqs = Array.isArray(db.requests[d]) ? db.requests[d] : Object.values(db.requests[d]||{}); const req = reqs.find(x => x && x.id === reqId); if(!req) return;
    const nDataNascita = document.getElementById('aDataNascita') ? document.getElementById('aDataNascita').value : "";
    const nCam = document.getElementById('aCam') ? document.getElementById('aCam').value : "";
    const newApp = { id: "APP" + Date.now(), reqId: reqId, ora: confOra, cab: document.getElementById("aCab").value, cam: nCam, cog: document.getElementById("aCog").value.trim(), tel: (document.getElementById("aTel") ? document.getElementById("aTel").value.trim() : ""), dataNascita: nDataNascita, serv: sName, dur: parseInt(document.getElementById("aDur").value) || 30, price: parseFloat(document.getElementById("aPrice").value) || 0, op: (document.getElementById("aOp") ? document.getElementById("aOp").value : ""), note: (document.getElementById("aNote") ? document.getElementById("aNote").value : ""), patologie: "", eseguito: false, pagato: false, fromReception: true };
    const dbRefLocal = firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId); let apps = Array.isArray(db.app[d]) ? db.app[d] : Object.values(db.app[d]||{}); apps.push(newApp); req.status = 'accepted';
    const isChanged = confOra !== oldOra; const logMsg = isChanged ? `Orario Modificato: Da ${oldOra} a ${confOra}.` : `Confermato.`;
    Promise.all([ dbRefLocal.child('app').child(d).set(apps), dbRefLocal.child('requests').child(d).set(reqs), dbRefLocal.child('requests_log').child(reqId).update({ type: isChanged ? 'modified-accepted' : 'accepted', ora: confOra, msg: logMsg, date: new Date().toLocaleString('it-IT'), timestamp: Date.now() }) ]).then(() => { closeSidebar(null, true); showToast("Inserito in Agenda!"); });
}

window.sysToggleEseguitoAgenda = function(e, date, appId) { 
    e.stopPropagation(); 
    if(window.isDayClosed(date)) return showToast("⛔ GIORNATA CHIUSA: Impossibile modificare le spunte.");
    let dayApps = Array.isArray(db.app[date]) ? db.app[date] : Object.values(db.app[date]||{}); 
    const idx = dayApps.findIndex(a => a && a.id === appId); 
    if(idx > -1) { 
        const ns = !dayApps[idx].eseguito; 
        dayApps[idx].eseguito = ns; 
        
        // Modifica visiva istantanea
        const base = e.currentTarget.closest('.app-base');
        if (base) {
            if (ns) base.classList.add('eseguito-style');
            else base.classList.remove('eseguito-style');
        }
        
        db.app[date] = dayApps; // Sincronizzazione in RAM per render locale
        firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + window.twStructId + '/app/' + date).set(dayApps).then(() => showToast(ns ? "Eseguito!" : "Spunta Rimossa!")); 
    } 
}

// ======= MOTORE TEMPLATE WHATSAPP =======
window.sysShareWA = function() { 
    const id = document.getElementById("mId").value; 
    if(!id || id === "") { return showToast("Devi prima salvare l'appuntamento in Agenda per inviare WhatsApp!"); }
    const d = document.getElementById("mainDate").value; 
    let apps = Array.isArray(db.app[d]) ? db.app[d] : Object.values(db.app[d]||{}); 
    const app = apps.find(x => x && x.id === id); 
    if(app && app.tel) { 
        const appData = { nome: app.cog || 'Ospite', data: d.split('-').reverse().join('/'), ora: app.ora || '', servizio: app.serv || 'Trattamento', tel: app.tel };
        if(typeof window.sysOpenTemplateSelector === 'function') { window.sysOpenTemplateSelector(appData); }
    } else { showToast("Impossibile inviare: manca il numero di telefono del cliente."); } 
};

window.sysOpenTemplateSelector = function(appData) {
    const structId = window.twStructId || localStorage.getItem('tw_structure_id');
    let modal = document.getElementById('waTemplateModal');
    if(!modal) {
        const modalHTML = `
        <div id="waTemplateModal" class="modal-overlay" style="z-index:9999; display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); align-items:center; justify-content:center; backdrop-filter:blur(3px); padding:15px;" onclick="if(event.target===this) this.style.display='none'">
            <div class="modal-box" style="background:var(--bg-panel); border:1px solid var(--border-line); border-radius:16px; padding:25px; width:100%; max-width:450px; box-shadow:0 10px 30px rgba(0,0,0,0.5);">
                <h3 style="margin-top:0; color:var(--green); border-bottom:1px solid var(--border-line); padding-bottom:10px;"><i class="material-icons-round" style="vertical-align:middle;">whatsapp</i> Scegli il Template da Inviare</h3>
                <div id="waTemplateList" style="display:flex; flex-direction:column; gap:10px; max-height:400px; overflow-y:auto; margin-bottom:15px; padding-right:5px;"></div>
                <button class="btn-save btn-outline" style="margin:0; width:100%; padding:14px; border-radius:8px; border:1px solid var(--border-line); background:transparent; color:var(--text-muted); cursor:pointer; font-weight:bold;" onclick="document.getElementById('waTemplateModal').style.display='none'">ANNULLA</button>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        modal = document.getElementById('waTemplateModal');
    }
    const listDiv = document.getElementById('waTemplateList'); listDiv.innerHTML = "<div style='text-align:center; padding:20px; color:var(--text-muted); font-size:13px;'>Sincronizzazione template aziendali...</div>"; modal.style.display = 'flex';
    firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + structId + '/templates').once('value').then(snap => {
        const data = snap.val() || { it: {}, en: {} }; const templates = [...Object.values(data.it || {}), ...Object.values(data.en || {})];
        if(templates.length === 0) { listDiv.innerHTML = "<div style='text-align:center; padding:20px; color:var(--red); font-weight:bold;'>Nessun template trovato.<br><span style='font-size:12px; color:var(--text-muted); font-weight:normal; margin-top:5px; display:block;'>Chiedi all'Admin di assegnare i template a questa struttura.</span></div>"; return; }
        let html = "";
        templates.forEach(t => {
            let finalMsg = (t.testo || "").replace(/\{\{NOME\}\}/g, appData.nome).replace(/\{\{DATA\}\}/g, appData.data).replace(/\{\{ORA\}\}/g, appData.ora).replace(/\{\{SERVIZIO\}\}/g, appData.servizio);
            const safeMsg = encodeURIComponent(finalMsg); let tel = appData.tel.replace(/\D/g, ''); if(!tel.startsWith('39') && tel.length <= 10) tel = '39' + tel;
            html += `<button class="btn-save" style="background:var(--bg-body); color:var(--text-main); border:1px solid var(--border-line); border-radius:8px; display:flex; flex-direction:column; align-items:flex-start; text-align:left; padding:15px; margin:0; cursor:pointer; transition:0.2s;" onmouseover="this.style.borderColor='var(--green)'" onmouseout="this.style.borderColor='var(--border-line)'" onclick="window.open('https://wa.me/${tel}?text=${safeMsg}', '_blank'); document.getElementById('waTemplateModal').style.display='none';"><b style="color:var(--green); font-size:14px; margin-bottom:5px; text-transform:uppercase;"><i class="material-icons-round" style="font-size:16px; vertical-align:middle;">send</i> ${t.titolo}</b><span style="font-size:12px; color:var(--text-muted); font-weight:normal; line-height:1.4; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${finalMsg.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</span></button>`;
        });
        listDiv.innerHTML = html;
    });
};

function tToM(t) { if(!t || typeof t !== 'string') return 0; const p = t.split(':'); return (parseInt(p[0])||0)*60 + (parseInt(p[1])||0); }
function mToT(m) { const h=Math.floor(m/60); const mm=m%60; return `${String(h).padStart(2,'0')}:${String(mm).padStart(2,'0')}`; }
function getSlots() { let s=[]; for(let i=10*60; i<=20*60; i+=10) s.push(mToT(i)); return s; }

window.render = function() {
    try {
        const grid = document.getElementById("mainGrid"); if(!grid || grid.style.display === 'none') return;
        const selOp = document.getElementById("aOp");
        if(selOp && db.staff) {
            const currentVal = selOp.value; selOp.innerHTML = '<option value="">-- Seleziona Operatore --</option>';
            const staffList = Array.isArray(db.staff) ? db.staff : Object.values(db.staff);
            staffList.forEach(s => { if(s && s.nome) selOp.innerHTML += `<option value="${s.nome}">${s.nome} ${s.cognome || ''}</option>`; });
            selOp.value = currentVal;
        }
        const d = document.getElementById("mainDate").value; if(!d) return;
        const nCabine = (db.settings && db.settings.cabine) ? parseInt(db.settings.cabine) : 2;
        const slots = getSlots();
        let dayApps = db.app[d] || []; if (!Array.isArray(dayApps)) dayApps = Object.values(dayApps);
        let dayReqs = db.requests[d] || []; if (!Array.isArray(dayReqs)) dayReqs = Object.values(dayReqs);

        if(window.isDayClosed(d)) {
            document.getElementById("mainDateControls").style.border = "2px solid var(--red)";
            document.getElementById("mainDateControls").style.boxShadow = "0 0 10px rgba(239, 68, 68, 0.4)";
            document.getElementById("mainDateControls").title = "Giornata Chiusa dal Manager - Modifiche disabilitate";
        } else {
            document.getElementById("mainDateControls").style.border = "1px solid var(--border-line)";
            document.getElementById("mainDateControls").style.boxShadow = "none";
            document.getElementById("mainDateControls").title = "";
        }

        let h = "";
        for(let c = 1; c <= nCabine; c++) {
            h += `<div class="colonna"><div class="col-head">CABINA ${c}</div>`;
            slots.forEach(s => {
                const sMin = tToM(s);
                const startApp = dayApps.find(x => x && x.ora === s && parseInt(x.cab) === c);
                const busyApp = dayApps.find(x => { if(!x || !x.ora) return false; const start = tToM(x.ora); const end = start + (parseInt(x.dur) || 30); return parseInt(x.cab) === c && sMin >= start && sMin < end; });
                const startReq = dayReqs.find(x => x && x.ora === s && parseInt(x.cab) === c && x.status === 'pending');
                const busyReq = dayReqs.find(x => { if(!x || !x.ora || x.status !== 'pending') return false; const start = tToM(x.ora); const end = start + (parseInt(x.dur) || 30); return parseInt(x.cab) === c && sMin >= start && sMin < end; });
                
                if(startApp) {
                    let isEseg = "";
                    if(startApp.pagato) isEseg = "pagato-style";
                    else if(startApp.eseguito) isEseg = "eseguito-style";

                    const slotsCount = Math.ceil((parseInt(startApp.dur) || 30) / 10);
                    const hCss = `height: calc(${slotsCount * 100}% + ${slotsCount - 1}px - 6px); top: 3px;`;
                    let noteHtml = startApp.note ? `<div class="app-note-preview"><i class="material-icons-round" style="font-size:10px; vertical-align:middle">chat</i> ${startApp.note}</div>` : '';
                    let safeName = (startApp.cog || 'N.D.').replace(/'/g, "\\'");
                    
                    h += `<div class="time-row"><div class="time-lbl">${s}</div>
                          <div class="slot" data-ora="${s}" data-cab="${c}" ondragover="sysAllowDrop(event)" ondragleave="sysDragLeave(event)" ondrop="sysDrop(event)">
                            <div class="app-base ${isEseg}" style="${hCss}" draggable="true" ondragstart="sysDragStart(event, '${startApp.id}')" onclick="sysOpenEdit('${startApp.id}')" ondragend="this.classList.remove('dragging')">
                                <div class="app-info-col">
                                    <b style="cursor:pointer; pointer-events:auto;" onclick="sysOpenCustomerProfile(event, '${safeName}')">Cam ${startApp.cam || '?'} - ${startApp.cog || 'N.D.'}</b>
                                    <span style="font-size:11px; margin-bottom:2px; opacity:0.9;">${startApp.serv || '-'} (${startApp.dur||30} min)</span>
                                    <span style="font-size:10px; font-weight:bold; color:var(--gold);">OP: ${startApp.op || '-'}</span>
                                    ${noteHtml}
                                </div>
                                <button class="btn-quick-eseg" onclick="sysToggleEseguitoAgenda(event, '${d}', '${startApp.id}')"><i class="material-icons-round">check</i></button>
                            </div>
                          </div></div>`;
                } else if(busyApp) { h += `<div class="time-row"><div class="time-lbl">${s}</div><div class="slot"><div class="app-busy" onclick="sysOpenEdit('${busyApp.id}')"></div></div></div>`;
                } else if(startReq) {
                    const slotsCount = Math.ceil((parseInt(startReq.dur) || 30) / 10); const hCss = `height: calc(${slotsCount * 100}% + ${slotsCount - 1}px - 6px); top: 3px;`;
                    let noteHtml = startReq.note ? `<div class="app-note-preview"><i class="material-icons-round" style="font-size:10px; vertical-align:middle">chat</i> ${startReq.note}</div>` : '';
                    h += `<div class="time-row"><div class="time-lbl">${s}</div>
                          <div class="slot"><div class="app-base req-style" style="${hCss}" onclick="sysOpenRequestSidebar('${startReq.id}')">
                                <div class="app-info-col">
                                    <b><i class="material-icons-round" style="font-size:12px">notifications_active</i> RICHIESTA SPA</b>
                                    <span style="font-size:11px; margin-bottom:2px; opacity:0.9;">Cam ${startReq.cam || '?'} - ${startReq.cog || 'Ospite'}</span>
                                    <span style="font-size:10px; font-weight:bold;">${startReq.serv || '-'} (${startReq.dur||30} min)</span>
                                    ${noteHtml}
                                </div>
                            </div></div></div>`;
                } else if(busyReq) { h += `<div class="time-row"><div class="time-lbl">${s}</div><div class="slot"><div class="app-busy req-busy" onclick="sysOpenRequestSidebar('${busyReq.id}')"></div></div></div>`;
                } else { h += `<div class="time-row"><div class="time-lbl">${s}</div><div class="slot" data-ora="${s}" data-cab="${c}" ondragover="sysAllowDrop(event)" ondragleave="sysDragLeave(event)" ondrop="sysDrop(event)" onclick="sysOpenSlot('${s}', ${c})"></div></div>`; }
            });
            h += `</div>`;
        }
        grid.innerHTML = h;
        if(window.sysApplyZoom) window.sysApplyZoom();
    } catch(err) {
        console.error("Errore nel render della griglia: ", err);
    }
};

// ======= MOTORE ZOOM AGENDA =======
window.sysSetZoom = function(offset) {
    const slider = document.getElementById('gridZoom');
    if(!slider) return;
    let val = parseInt(slider.value) + offset;
    if(val < 50) val = 50;
    if(val > 150) val = 150;
    slider.value = val;
    window.sysApplyZoom();
};

window.sysApplyZoom = function() {
    const slider = document.getElementById('gridZoom');
    if(!slider) return;
    const scale = parseInt(slider.value) / 100;
    const baseHeight = 75; 
    const newHeight = Math.floor(baseHeight * scale);
    
    let styleEl = document.getElementById('dynamicZoomStyle');
    if(!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'dynamicZoomStyle';
        document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = `.time-row { height: ${newHeight}px !important; }`;
};