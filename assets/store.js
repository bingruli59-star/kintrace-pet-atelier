(() => {
'use strict';
const base=document.documentElement.dataset.root||'./';
const catalog=window.CATALOG; if(!catalog)return;
const products=Object.fromEntries(catalog.products.map(p=>[p.slug,p]));
const key='kintrace-pet-atelier-v3';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>new Intl.NumberFormat('en-US',{style:'currency',currency:catalog.currency||'USD',minimumFractionDigits:Number.isInteger(Number(v))?0:2,maximumFractionDigits:2}).format(v);
const validQuantity=n=>Math.max(1,Math.min(5,Math.floor(Number(n)||1)));
const photoLimit=8*1024*1024;
let bag=[];let photo=null;let photoURL=null;let photoReading=false;let toastTimer;
function notice(message){const toast=$('#toast');toast.textContent=message;toast.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),3000);}
function readBag(){try{const stored=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(stored))return stored.filter(i=>i&&typeof i.id==='string'&&typeof i.slug==='string'&&Object.hasOwn(products,i.slug)).slice(0,50).map(i=>({id:i.id.slice(0,80),slug:i.slug,quantity:validQuantity(i.quantity),options:i.options&&typeof i.options==='object'?Object.fromEntries(Object.entries(i.options).filter(([k,v])=>typeof v==='string').slice(0,8).map(([k,v])=>[k.slice(0,100),v.slice(0,150)])):{},text:String(i.text||'').slice(0,120),photoName:String(i.photoName||'').slice(0,200)}));}catch{}return [];}
bag=readBag();
function count(){const n=bag.reduce((s,i)=>s+i.quantity,0);$$('[data-cart-count]').forEach(el=>el.textContent=n);}
function persist(){try{localStorage.setItem(key,JSON.stringify(bag));return true;}catch{notice('Browser storage is unavailable. This bag will not persist after navigation.');return false;}}
function properties(item){const entries=Object.entries(item.options).map(([k,v])=>`${safe(k)}: ${safe(v)}`);if(item.text)entries.push(`Personal detail: ${safe(item.text)}`);if(item.photoName)entries.push(`Photo filename: ${safe(item.photoName)} (file stays on the original page; not uploaded)`);return entries.join('<br>');}
function total(){return bag.reduce((s,i)=>s+products[i.slug].price*i.quantity,0);}
function media(p){
 const layout=p.atlas?`--atlas-x:${p.atlas.column*50}%;--atlas-y:${p.atlas.row*100}%`:'--view:0%';
 return `<div class="product-media${p.atlas?' atlas-media':''}" role="img" aria-label="${safe(p.name+' AI concept')}" style="background-image:url('${base+p.image}');${layout}"></div>`;
}
function currentCartItem(id){
 const displayed=bag.find(item=>item.id===id);
 bag=readBag();
 const current=bag.find(item=>item.id===id);
 if(displayed&&current&&JSON.stringify(displayed)===JSON.stringify(current))return current;
 renderCart();count();
 notice('This selection changed on another page. Review your updated bag before trying again.');
 return null;
}
function renderCart(){
 const holder=$('#cart-items');if(holder){
 const focused=document.activeElement;
 const action=holder.contains(focused)&&['data-bag-quantity','data-bag-remove'].find(attribute=>focused.hasAttribute(attribute));
 const controls=action?`[${action}]`:null;
 const index=controls?[...holder.querySelectorAll(controls)].indexOf(focused):-1;
 holder.innerHTML=bag.length?bag.map(i=>{const p=products[i.slug];return `<article class="cart-item"><a href="${base}products/${p.slug}/index.html">${media(p)}</a><div><h3><a href="${base}products/${p.slug}/index.html">${safe(p.name)}</a></h3><p class="cart-properties">${properties(i)}</p><p class="cart-item-price">${money(p.price)} each · ${money(p.price*i.quantity)} line total</p><div class="cart-item-actions"><a class="text-link bag-edit-link" data-bag-edit="${safe(i.id)}" href="${base}products/${p.slug}/index.html?edit=${encodeURIComponent(i.id)}" aria-label="Edit options for ${safe(p.name)}">Edit options</a><label>Qty <select data-bag-quantity="${safe(i.id)}" aria-label="Quantity for ${safe(p.name)}">${[1,2,3,4,5].map(n=>`<option ${n===i.quantity?'selected':''}>${n}</option>`).join('')}</select></label><button class="text-link" data-bag-remove="${safe(i.id)}">Remove</button></div></div></article>`;}).join(''):`<div class="empty-bag"><h2>Room for something meaningful.</h2><p>Your preview bag is empty.</p><a class="button secondary" href="${base}shop/index.html">Explore the collection ↗</a></div>`;
 if(controls){
  const updated=[...holder.querySelectorAll(controls)];
  const sameLine=updated.find(control=>control.getAttribute(action)===focused.getAttribute(action));
  const target=sameLine??updated[Math.min(index,updated.length-1)]??holder.querySelector('.empty-bag a');
  target?.focus();
 }
 $('#cart-total').textContent=money(total());const link=$('#checkout-link');link.setAttribute('aria-disabled',String(!bag.length));link.classList.toggle('disabled',!bag.length);link.onclick=event=>{if(!bag.length){event.preventDefault();notice('Choose a design before previewing checkout.');}};
 $$('[data-bag-quantity]').forEach(el=>el.addEventListener('change',()=>{const item=currentCartItem(el.dataset.bagQuantity);if(!item)return;const previous=item.quantity;item.quantity=validQuantity(el.value);if(!persist()){item.quantity=previous;notice('Quantity could not be saved. Your original selection has been kept.');}renderCart();count();}));
 $$('[data-bag-remove]').forEach(el=>el.addEventListener('click',()=>{const item=currentCartItem(el.dataset.bagRemove);if(!item)return;const previous=bag;bag=bag.filter(candidate=>candidate.id!==item.id);if(!persist()){bag=previous;notice('This selection could not be removed. It has been kept in your bag.');}renderCart();count();}));
 }
 const checkout=$('#checkout-items');if(checkout){checkout.innerHTML=bag.map(i=>`<div class="checkout-item"><strong><span>${safe(products[i.slug].name)} × ${i.quantity}</span><span>${money(products[i.slug].price*i.quantity)}</span></strong><p>${properties(i)}</p></div>`).join('');$('#checkout-total').textContent=money(total());$('#finish-preview').disabled=!bag.length;$('#checkout-empty').hidden=!!bag.length;}
}
count();renderCart();
const mobileNav=$('[data-mobile-nav]');
const mobileToggle=$('[data-mobile-toggle]');
function setMobileNavigation(open){
 mobileNav.hidden=!open;
 mobileToggle.setAttribute('aria-expanded',String(open));
 mobileToggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
}
if(mobileNav&&mobileToggle){
 mobileToggle.addEventListener('click',()=>setMobileNavigation(mobileNav.hidden));
}
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||event.defaultPrevented||$('dialog[open]'))return;
 const menu=$('.shop-menu');
 if(menu)menu.open=false;
 if(!mobileNav||!mobileToggle||mobileNav.hidden)return;
 const focusWasInside=mobileNav.contains(document.activeElement);
 setMobileNavigation(false);
 if(focusWasInside)mobileToggle.focus();
});
const search=$('#search-dialog');
const searchText=value=>value.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ')??'';
const searchIndex=catalog.products.map(product=>{
 const names=[searchText(product.name),searchText(product.cnName??'')];
 const terms=searchText([product.tagline,product.description,product.collection].join(' '));
 return {product,names,text:[...names,terms].join(' ')};
});
function runSearch(){
 const input=$('#search-input').value.trim();
 const query=searchText(input);
 let matches=input?[]:catalog.products;
 if(query){
  const terms=query.split(' ');
  matches=searchIndex
   .filter(entry=>terms.every(term=>entry.text.includes(term)))
   .map(({product,names})=>({
    product,
    rank:names.includes(query)?2:Number(names.some(name=>terms.every(term=>name.includes(term))))
   }))
   .sort((a,b)=>b.rank-a.rank)
   .map(entry=>entry.product);
 }
 matches=matches.slice(0,12);
 $('#search-results').innerHTML=matches.length?matches.map(p=>`<a class="search-result" href="${base}products/${p.slug}/index.html"><span>${safe(p.name)}<small>${safe(p.tagline)}</small></span><span>${money(p.price)} ↗</span></a>`).join(''):`<p class="search-empty">No designs found. Try “nose”, “care”, “home” or “travel”.</p>`;
}
$$('[data-search-open]').forEach(el=>el.addEventListener('click',()=>{runSearch();search.showModal();$('#search-input').focus();}));
$('[data-close-search]')?.addEventListener('click',()=>search.close());$('#search-input')?.addEventListener('input',runSearch);
const added=$('#added-dialog');$$('[data-close-added]').forEach(el=>el.addEventListener('click',()=>added.close()));
for(const dialog of [search,added])dialog?.addEventListener('click',e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();}});
const grid=$('#catalog-grid');
const browseOptions={pet:['dog','cat'],sort:['low','high','name']};
function validBrowseQuery(query){
 const context=new URLSearchParams();
 for(const [name,values] of Object.entries(browseOptions)){
  const value=query.get(name);
  if(values.includes(value))context.set(name,value);
 }
 return context;
}
function browseURL(href,query){
 const url=new URL(href);
 for(const name of Object.keys(browseOptions)){
  if(query.has(name))url.searchParams.set(name,query.get(name));
  else if(url.searchParams.has(name))url.searchParams.delete(name);
 }
 return url.href;
}
function setBrowseLinks(links,query){
 for(const link of links){
  const href=browseURL(link.href,query);
  if(href!==link.href)link.href=href;
 }
}
const initialBrowseQuery=validBrowseQuery(new URLSearchParams(location.search));
if(grid){
 const petFilter=$('#pet-filter');
 const sortFilter=$('#sort-filter');
 const cards=[...grid.querySelectorAll('.product-card')];
 const cardLinks=grid.querySelectorAll('.product-card a');
 const featuredOrder=new Map(cards.map((card,index)=>[card,index]));
 const cardSort={
  featured:(a,b)=>featuredOrder.get(a)-featuredOrder.get(b),
  name:(a,b)=>products[a.dataset.product].name.localeCompare(products[b.dataset.product].name),
  low:(a,b)=>Number(a.dataset.price)-Number(b.dataset.price),
  high:(a,b)=>Number(b.dataset.price)-Number(a.dataset.price)
 };
 function filterProducts(){
  const pet=petFilter.value;
  const sort=sortFilter.value;
  for(const card of cards)card.hidden=pet!=='all'&&!card.dataset.pets.split(' ').includes(pet);
  cards.sort(cardSort[sort]);
  for(const card of cards)grid.append(card);
  const count=cards.filter(card=>!card.hidden).length;
  $('[data-result-count]').textContent=`${count} design${count===1?'':'s'}`;
  $('#no-products').hidden=count!==0;

  const query=validBrowseQuery(new URLSearchParams({pet,sort}));
  const url=browseURL(location.href,query);
  if(url!==location.href)history.replaceState(history.state,'',url);
  setBrowseLinks(cardLinks,query);
 }
 petFilter.value=initialBrowseQuery.get('pet')??'all';
 sortFilter.value=initialBrowseQuery.get('sort')??'featured';
 petFilter.addEventListener('change',filterProducts);
 sortFilter.addEventListener('change',filterProducts);
 filterProducts();
}else if(initialBrowseQuery.toString()){
 setBrowseLinks($$('.breadcrumbs a'),initialBrowseQuery);
}
$$('[data-view]').forEach(button=>button.addEventListener('click',()=>{const view=button.dataset.view;const holder=$('#gallery-main');holder.dataset.currentView=view;const display=holder.querySelector('.product-media');display.style.setProperty('--view',view==='detail'?'50%':view==='context'?'100%':'0%');display.setAttribute('aria-label',products[$('[data-product-slug]').dataset.productSlug].name+' — AI concept '+view);$$('[data-view]').forEach(el=>{const active=el===button;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active));});}));
function clearPhoto(){photo=null;photoReading=false;if(photoURL)URL.revokeObjectURL(photoURL);photoURL=null;const preview=$('#photo-preview');if(preview){preview.hidden=true;preview.querySelector('img').removeAttribute('src');}}
const photoInput=$('#nose-photo');
photoInput?.addEventListener('change',()=>{
 clearPhoto();$('#product-error').textContent='';const file=photoInput.files?.[0];if(!file)return;
 if(!['image/jpeg','image/png'].includes(file.type)||!/^.+\.(jpe?g|png)$/i.test(file.name)){$('#product-error').textContent='Please choose a JPG or PNG image.';photoInput.value='';return;}
 if(file.size>photoLimit){$('#product-error').textContent='Please choose an image of 8 MB or less.';photoInput.value='';return;}
 photoReading=true;const chosen=file;photoURL=URL.createObjectURL(file);const candidateURL=photoURL;const image=new Image();
 image.onload=()=>{if(photoURL!==candidateURL)return;photo=chosen;photoReading=false;const preview=$('#photo-preview');preview.querySelector('img').src=candidateURL;preview.hidden=false;};
 image.onerror=()=>{if(photoURL!==candidateURL)return;clearPhoto();photoInput.value='';$('#product-error').textContent='This image could not be opened. Please choose another photo.';};image.src=candidateURL;
});
$('#remove-photo')?.addEventListener('click',()=>{clearPhoto();photoInput.value='';});
const productForm=$('#product-form');
const editId=productForm?new URLSearchParams(location.search).get('edit'):null;
const editProduct=productForm?products[$('[data-product-slug]').dataset.productSlug]:null;
const editOriginal=editId!==null?bag.find(i=>i.id===editId&&i.slug===editProduct.slug):null;
if(editId!==null){
 document.body.classList.add('editing-bag-item');
 const notice=$('#edit-notice');notice.hidden=false;
 if(editOriginal){
  $('#edit-message').textContent=editProduct.personalization.type==='nose-photo'?'Editing this preview selection. Only the previous photo filename was saved; choose the JPG or PNG again before saving.':'Editing this preview selection. Save to update it, or return to your bag without saving.';
  for(const select of productForm.querySelectorAll('[data-option-name]')){const value=editOriginal.options[select.dataset.optionName];if([...select.options].some(o=>o.value===value))select.value=value;}
  productForm.querySelector('[name=quantity]').value=String(editOriginal.quantity);
  const input=productForm.querySelector('[name=personal-text],[name=pet-name]');if(input)input.value=editOriginal.text.slice(0,input.maxLength>0?input.maxLength:32);
  productForm.querySelector('button[type=submit]').textContent='Save changes';
 }else{
  $('#edit-message').textContent='This selection is no longer in your bag or belongs to another design. Return to your bag to choose an item.';
  productForm.querySelector('button[type=submit]').disabled=true;
 }
}
const cuffPreview=$('#cuff-live-preview');
if(cuffPreview&&productForm&&editProduct?.slug==='trace-cuff'){
 const input=productForm.querySelector('[name=personal-text]');
 const layout=productForm.querySelector('[data-option-name="Engraving layout"]');
 const update=()=>{
  const text=input.value.trim(),two=layout.value==='Two short lines',breakAt=two?text.indexOf('|'):-1;
  $('#cuff-layout-label').textContent=layout.value?layout.value+' · local text study':'Choose a layout above.';
  $('#cuff-preview-line-1').textContent=(breakAt>=0?text.slice(0,breakAt).trim():text)||(!text?'Your pet’s name':'');
  const second=$('#cuff-preview-line-2');second.textContent=breakAt>=0?text.slice(breakAt+1).trim():'';second.hidden=!two||!second.textContent;
  $('#cuff-preview-status').textContent=!text?'Example placeholder. Type above to try your own message.':two&&breakAt<0?'Use | to propose a second line. Your text has not been changed.':breakAt>=0&&(!text.slice(0,breakAt).trim()||!text.slice(breakAt+1).trim())?'One proposed line is empty. Review the message before adding it.':'Reading study only. A maker must approve the actual inscription later.';
 };
 input.addEventListener('input',update);layout.addEventListener('change',update);update();
}
$('#product-form')?.addEventListener('submit',event=>{
 event.preventDefault();const form=event.currentTarget;const p=products[$('[data-product-slug]').dataset.productSlug];const error=$('#product-error');error.textContent='';
 bag=readBag();count();
 if(editId!==null){
  const current=bag.find(i=>i.id===editId&&i.slug===p.slug);
  if(!editOriginal||!current){error.textContent='This selection is no longer available to edit. Return to your bag.';return;}
  if(JSON.stringify(current)!==JSON.stringify(editOriginal)){error.textContent='This selection changed in another page. Return to your bag and reopen it before saving.';return;}
 }
 const choices=[...form.querySelectorAll('[data-option-name]')];const empty=choices.find(el=>!el.value);if(empty){error.textContent=`Please choose ${empty.dataset.optionName.toLowerCase()}.`;empty.focus();return;}
 if(p.personalization.type==='nose-photo'&&!photo){error.textContent=photoReading?'Your image is still being checked. Please wait.':'Please choose a clear JPG or PNG nose photo.';photoInput.focus();return;}
 const text=form.querySelector('[name=personal-text]')?.value.trim()||form.querySelector('[name=pet-name]')?.value.trim()||'';
 if(p.personalization.type==='text'&&!text){error.textContent='Please enter your personal detail.';form.querySelector('[name=personal-text]').focus();return;}
 const item={id:editId??(crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2)),slug:p.slug,quantity:validQuantity(form.querySelector('[name=quantity]').value),options:Object.fromEntries(choices.map(el=>[el.dataset.optionName,el.value])),text,photoName:photo?.name||''};
 const same=p.personalization.type==='none'?bag.find(i=>i.id!==editId&&i.slug===item.slug&&JSON.stringify(i.options)===JSON.stringify(item.options)):null;
 if(editId!==null){
  if(same&&same.quantity+item.quantity>5){error.textContent='This preview allows up to 5 of the same configuration. Your original selections have been kept.';return;}
  const before=bag;
  bag=same?bag.filter(i=>i.id!==editId).map(i=>i.id===same.id?{...i,quantity:i.quantity+item.quantity}:i):bag.map(i=>i.id===editId?item:i);
  if(!persist()){bag=before;error.textContent='Changes could not be saved in this browser. Your original selection has been kept.';return;}
  count();location.href=base+'cart/index.html';return;
 }
 if(same&&same.quantity+item.quantity>5){error.textContent='This preview allows up to 5 of the same configuration. Update the quantity in your bag.';return;}
 const previous=bag.map(i=>({...i,options:{...i.options}}));
 if(same)same.quantity+=item.quantity;else if(bag.length<50)bag.push(item);else{error.textContent='Your preview bag has reached 50 selections. Remove an item first.';return;}
 if(!persist()){bag=previous;count();error.textContent='Your selection could not be saved. Nothing was added; your existing bag has been kept.';return;}
 count();$('#added-name').textContent=p.name+' · '+money(p.price*item.quantity);added.showModal();
});
$('#finish-preview')?.addEventListener('click',()=>{if(!bag.length)return;$('#preview-complete').hidden=false;$('#finish-preview').disabled=true;$('#preview-complete').scrollIntoView({behavior:'smooth',block:'center'});});
$('#contact-form')?.addEventListener('submit',event=>{event.preventDefault();const question=$('#contact-question').value.trim();if(!question){$('#contact-error').textContent='Please write a question first.';return;}$('#contact-error').textContent='';$('#contact-draft').value=`Design question — ${$('#contact-product').value||'The collection'}\n\n${question}\n\nPrepared in the Kin & Trace design preview. Not sent.`;$('#contact-output').hidden=false;});
$('#copy-message')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#contact-draft').value);notice('Draft copied. Nothing has been sent.');}catch{$('#contact-draft').focus();$('#contact-draft').select();notice('Select and copy the draft manually. Nothing has been sent.');}});
window.addEventListener('pagehide',()=>{if(photoURL)URL.revokeObjectURL(photoURL);});
})();
