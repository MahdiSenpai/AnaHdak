import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, LifeBuoy, ShieldCheck, MessageSquare, AlertTriangle, LockKeyhole, Unlock, RefreshCw, Send, CheckCircle2 } from 'lucide-react';
import { supabase } from './lib/supabase';

type Ticket = { id:string; user_id:string; subject:string; category:string; description:string; status:string; admin_reply:string|null; created_at:string; updated_at:string; userName?:string };
type Moderation = { user_id:string; warning_count:number; is_blocked:boolean; blocked_at:string|null; updated_at:string; userName?:string };
type Warning = { id:string; user_id:string; request_id:string|null; reason:string; created_at:string; userName?:string };
const db = supabase as any;
const categories = [
  ['account_blocked','Compte bloqué'],['report_user','Signaler un utilisateur'],['fraud','Fraude'],['payment','Paiement'],['service_issue','Problème de prestation'],['technical','Problème technique'],['other','Autre']
];
const statusLabels:Record<string,string>={open:'Ouvert',in_progress:'En cours',resolved:'Résolu',closed:'Fermé'};
const dateLabel=(value:string)=>new Date(value).toLocaleString('fr-FR',{dateStyle:'medium',timeStyle:'short'});

export default function SupportCenter({userId,isAdmin,onBack}:{userId:string;isAdmin:boolean;onBack:()=>void}){
  const [tickets,setTickets]=useState<Ticket[]>([]);
  const [moderation,setModeration]=useState<Moderation[]>([]);
  const [warnings,setWarnings]=useState<Warning[]>([]);
  const [profiles,setProfiles]=useState<Record<string,string>>({});
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [tab,setTab]=useState<'tickets'|'moderation'>( 'tickets');
  const [selected,setSelected]=useState<string|null>(null);
  const [reply,setReply]=useState('');
  const [draft,setDraft]=useState({subject:'',category:'technical',description:''});

  const load=useCallback(async()=>{
    setLoading(true);setError('');
    const ticketQuery=db.from('support_tickets').select('id,user_id,subject,category,description,status,admin_reply,created_at,updated_at').order('created_at',{ascending:false});
    const [ticketResult, moderationResult, warningResult]=await Promise.all([
      ticketQuery,
      isAdmin?db.from('account_moderation').select('user_id,warning_count,is_blocked,blocked_at,updated_at').order('updated_at',{ascending:false}):Promise.resolve({data:[],error:null}),
      isAdmin?db.from('moderation_warnings').select('id,user_id,request_id,reason,created_at').order('created_at',{ascending:false}).limit(100):Promise.resolve({data:[],error:null})
    ]);
    if(ticketResult.error){setError(ticketResult.error.message);setTickets([]);setLoading(false);return;}
    if(moderationResult.error)setError(moderationResult.error.message);
    if(warningResult.error)setError(warningResult.error.message);
    const ticketRows=(ticketResult.data||[]) as Ticket[];
    const moderationRows=(moderationResult.data||[]) as Moderation[];
    const warningRows=(warningResult.data||[]) as Warning[];
    const ids=[...new Set([...ticketRows.map(x=>x.user_id),...moderationRows.map(x=>x.user_id),...warningRows.map(x=>x.user_id)])];
    let names:Record<string,string>={};
    if(ids.length){const p=await db.from('profiles').select('id,full_name').in('id',ids);if(!p.error)for(const row of p.data||[])names[row.id]=row.full_name||'Utilisateur';}
    setProfiles(names);
    setTickets(ticketRows.map(x=>({...x,userName:names[x.user_id]||'Utilisateur'})));
    setModeration(moderationRows.map(x=>({...x,userName:names[x.user_id]||'Utilisateur'})));
    setWarnings(warningRows.map(x=>({...x,userName:names[x.user_id]||'Utilisateur'})));
    setLoading(false);
  },[isAdmin,userId]);

  useEffect(()=>{void load();},[load]);

  async function createTicket(e:FormEvent){
    e.preventDefault();setBusy('create');setError('');setNotice('');
    const {error:insertError}=await db.from('support_tickets').insert({user_id:userId,subject:draft.subject.trim(),category:draft.category,description:draft.description.trim()});
    setBusy('');
    if(insertError){setError(insertError.message);return;}
    setDraft({subject:'',category:'technical',description:''});setNotice('Votre demande a bien été envoyée au support.');await load();
  }

  async function saveTicket(ticket:Ticket){
    setBusy(ticket.id);setError('');setNotice('');
    const {error:updateError}=await db.from('support_tickets').update({admin_reply:reply.trim()||null,status:ticket.status,updated_at:new Date().toISOString()}).eq('id',ticket.id);
    setBusy('');
    if(updateError){setError(updateError.message);return;}
    setNotice('Réponse et statut enregistrés.');setSelected(null);setReply('');await load();
  }

  async function changeStatus(ticket:Ticket,status:string){
    setBusy(ticket.id);setError('');
    const {error:updateError}=await db.from('support_tickets').update({status,updated_at:new Date().toISOString()}).eq('id',ticket.id);
    setBusy('');
    if(updateError){setError(updateError.message);return;}
    setTickets(current=>current.map(t=>t.id===ticket.id?{...t,status}:t));
  }

  async function toggleBlock(item:Moderation){
    setBusy(item.user_id);setError('');setNotice('');
    const {error:updateError}=await db.from('account_moderation').update({is_blocked:!item.is_blocked,blocked_at:item.is_blocked?null:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('user_id',item.user_id);
    setBusy('');
    if(updateError){setError(updateError.message);return;}
    setNotice(item.is_blocked?'Compte débloqué.':'Compte bloqué.');await load();
  }

  const activeTicket=tickets.find(t=>t.id===selected);
  return <main className="support-page">
    <style>{`
      .support-page{max-width:1180px;margin:0 auto;padding:48px 28px 90px;min-height:70vh;color:#293328}
      .support-head{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:28px}
      .support-head h1{font:700 38px Manrope,sans-serif;letter-spacing:-1.5px;margin:7px 0}
      .support-head p,.support-muted{color:#7c8678;font-size:13px}
      .support-back,.support-tab,.support-action{display:inline-flex;align-items:center;gap:8px;border:1px solid #e4e9df;background:#fff;border-radius:9px;padding:10px 13px;color:#45513f;font-size:12px;font-weight:700}
      .support-tabs{display:flex;gap:10px;margin:22px 0;border-bottom:1px solid #e5e9e1;padding-bottom:12px}
      .support-tab.active{background:#263126;color:#fff;border-color:#263126}
      .support-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,.8fr);gap:20px}
      .support-card{background:#fff;border:1px solid #e8ece4;border-radius:14px;padding:20px;margin-bottom:14px}
      .support-card h2,.support-card h3{font-size:16px;margin:0 0 12px}
      .support-card p{font-size:12px;line-height:1.7;color:#667160;white-space:pre-wrap}
      .support-meta{display:flex;flex-wrap:wrap;gap:9px;color:#879082;font-size:10px;margin:8px 0 13px}
      .support-pill{display:inline-flex;border-radius:30px;padding:5px 9px;background:#edf2e6;color:#62783b;font-size:10px;font-weight:800}
      .support-form label{display:flex;flex-direction:column;gap:7px;font-size:11px;font-weight:700;color:#4e5949;margin:12px 0}
      .support-form input,.support-form textarea,.support-form select,.support-reply{width:100%;border:1px solid #e2e8dc;background:#fbfcf9;border-radius:8px;padding:12px;font:12px inherit;color:#293328}
      .support-form textarea,.support-reply{min-height:115px;resize:vertical}
      .support-primary{border:0;border-radius:9px;background:#263126;color:#fff;padding:12px 16px;font-size:12px;font-weight:800;display:inline-flex;align-items:center;gap:8px;cursor:pointer}
      .support-primary:disabled{opacity:.55;cursor:wait}
      .support-list{display:grid;gap:12px}
      .support-ticket{border:1px solid #e7ebe3;border-radius:12px;padding:16px;background:#fff}
      .support-ticket-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
      .support-ticket-top h3{font-size:14px;margin:0}
      .support-ticket-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
      .support-action{cursor:pointer;padding:8px 10px}
      .support-alert{padding:12px 14px;border-radius:9px;background:#fff5e8;color:#8a5b24;font-size:12px;margin:12px 0}
      .support-success{padding:12px 14px;border-radius:9px;background:#edf5e7;color:#4f7136;font-size:12px;margin:12px 0}
      .support-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px}
      .support-stat{background:#fff;border:1px solid #e8ece4;border-radius:12px;padding:15px}
      .support-stat b{display:block;font-size:25px}.support-stat span{font-size:10px;color:#7d8778}
      .support-empty{padding:35px;text-align:center;background:#fff;border:1px dashed #d8dfd0;border-radius:12px;color:#7c8975;font-size:12px}
      @media(max-width:760px){.support-page{padding:32px 16px 70px}.support-head{align-items:flex-start;flex-direction:column}.support-head h1{font-size:30px}.support-grid{grid-template-columns:1fr}.support-stats{grid-template-columns:1fr 1fr}}
    `}</style>
    <div className="support-head"><div><span className="kicker">ANA HDAK / {isAdmin?'ADMINISTRATION':'ASSISTANCE'}</span><h1>{isAdmin?'Centre d’administration':'Centre de support'}.</h1><p>{isAdmin?'Gérez les demandes, les réponses et la modération de la communauté.':'Une question ou un problème ? Envoyez une demande à notre équipe.'}</p></div><button className="support-back" onClick={onBack}><ArrowLeft size={16}/>Retour</button></div>
    {error&&<div className="support-alert">{error}</div>}{notice&&<div className="support-success"><CheckCircle2 size={15} style={{display:'inline',verticalAlign:'middle',marginRight:6}}/>{notice}</div>}
    {isAdmin?<><div className="support-stats"><div className="support-stat"><b>{tickets.filter(t=>t.status==='open').length}</b><span>Tickets ouverts</span></div><div className="support-stat"><b>{tickets.filter(t=>t.status==='in_progress').length}</b><span>En cours</span></div><div className="support-stat"><b>{moderation.filter(m=>m.is_blocked).length}</b><span>Comptes bloqués</span></div></div>
      <div className="support-tabs"><button className={'support-tab '+(tab==='tickets'?'active':'')} onClick={()=>setTab('tickets')}><MessageSquare size={16}/>Demandes de support ({tickets.length})</button><button className={'support-tab '+(tab==='moderation'?'active':'')} onClick={()=>setTab('moderation')}><ShieldCheck size={16}/>Modération ({warnings.length})</button><button className="support-tab" onClick={()=>void load()}><RefreshCw size={15}/>Actualiser</button></div>
      {tab==='tickets'?<div className="support-grid"><section><h2>Demandes reçues</h2>{loading?<div className="support-empty">Chargement…</div>:tickets.length?<div className="support-list">{tickets.map(ticket=><article className="support-ticket" key={ticket.id}><div className="support-ticket-top"><div><h3>{ticket.subject}</h3><div className="support-meta"><span>{ticket.userName}</span><span>{dateLabel(ticket.created_at)}</span><span>{categories.find(c=>c[0]===ticket.category)?.[1]||ticket.category}</span></div></div><span className="support-pill">{statusLabels[ticket.status]||ticket.status}</span></div><p>{ticket.description}</p><div className="support-ticket-actions"><button className="support-action" onClick={()=>{setSelected(ticket.id);setReply(ticket.admin_reply||'')}}>Ouvrir / répondre</button><select aria-label="Statut du ticket" value={ticket.status} onChange={e=>void changeStatus(ticket,e.target.value)}><option value="open">Ouvert</option><option value="in_progress">En cours</option><option value="resolved">Résolu</option><option value="closed">Fermé</option></select></div></article>)}</div>:<div className="support-empty">Aucune demande pour le moment.</div>}</section>
        <aside className="support-card"><h2>{activeTicket?'Répondre à la demande':'Traitement des demandes'}</h2>{activeTicket?<><p><b>{activeTicket.subject}</b><br/>{activeTicket.description}</p><label className="support-muted">Réponse visible par l’utilisateur<textarea className="support-reply" value={reply} onChange={e=>setReply(e.target.value)} placeholder="Rédigez votre réponse…"/></label><div className="support-ticket-actions"><button className="support-primary" disabled={busy===activeTicket.id} onClick={()=>void saveTicket(activeTicket)}><Send size={15}/>Enregistrer la réponse</button><button className="support-action" onClick={()=>setSelected(null)}>Fermer</button></div></>:<p>Sélectionnez une demande pour consulter son contenu, rédiger une réponse et suivre son traitement.</p>}</aside></div>:<div className="support-grid"><section><h2>Comptes suivis</h2>{moderation.length?<div className="support-list">{moderation.map(item=><article className="support-ticket" key={item.user_id}><div className="support-ticket-top"><div><h3>{item.userName}</h3><div className="support-meta"><span>{item.warning_count} avertissement(s)</span><span>Dernière activité : {dateLabel(item.updated_at)}</span></div></div><span className="support-pill">{item.is_blocked?'Bloqué':'Actif'}</span></div><div className="support-ticket-actions"><button className="support-action" disabled={busy===item.user_id} onClick={()=>void toggleBlock(item)}>{item.is_blocked?<><Unlock size={14}/>Débloquer</>:<><LockKeyhole size={14}/>Bloquer</>}</button></div></article>)}</div>:<div className="support-empty">Aucun compte suivi pour le moment.</div>}</section><section><h2>Derniers avertissements</h2>{warnings.length?<div className="support-list">{warnings.slice(0,30).map(w=><article className="support-ticket" key={w.id}><div className="support-ticket-top"><h3>{w.userName}</h3><span className="support-meta">{dateLabel(w.created_at)}</span></div><p><AlertTriangle size={14} style={{display:'inline',verticalAlign:'middle',marginRight:5}}/>Motif : {w.reason==='language'?'Langage interdit':w.reason}</p></article>)}</div>:<div className="support-empty">Aucun avertissement enregistré.</div>}</section></div>}</>
    :<><div className="support-grid"><section><div className="support-card"><h2><LifeBuoy size={18} style={{display:'inline',verticalAlign:'middle',marginRight:8}}/>Contacter le support</h2><form className="support-form" onSubmit={createTicket}><label>Objet<input required minLength={4} maxLength={120} value={draft.subject} onChange={e=>setDraft({...draft,subject:e.target.value})} placeholder="Ex. Mon compte est bloqué"/></label><label>Catégorie<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{categories.map(c=><option value={c[0]} key={c[0]}>{c[1]}</option>)}</select></label><label>Décrivez votre problème<textarea required minLength={10} maxLength={5000} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})} placeholder="Expliquez-nous ce qui s’est passé…"/></label><button className="support-primary" disabled={busy==='create'}><Send size={15}/>Envoyer la demande</button></form></div></section><section><h2>Mes demandes</h2>{loading?<div className="support-empty">Chargement…</div>:tickets.length?<div className="support-list">{tickets.map(ticket=><article className="support-ticket" key={ticket.id}><div className="support-ticket-top"><h3>{ticket.subject}</h3><span className="support-pill">{statusLabels[ticket.status]||ticket.status}</span></div><div className="support-meta"><span>{dateLabel(ticket.created_at)}</span><span>{categories.find(c=>c[0]===ticket.category)?.[1]||ticket.category}</span></div><p>{ticket.description}</p>{ticket.admin_reply&&<div className="support-success"><b>Réponse du support</b><p>{ticket.admin_reply}</p></div>}</article>)}</div>:<div className="support-empty">Vous n’avez pas encore envoyé de demande.</div>}</section></div></>}
  </main>;
}
