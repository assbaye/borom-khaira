// Borom Khaïra Livraison – script du site (aucune dépendance, aucun serveur)

const WHATSAPP = '221775946864';

// Quartiers regroupés par couronne autour du Plateau.
// Le prix dépend de l'écart entre couronnes (voir TARIFS). À ajuster avec la liste exacte des quartiers.
const COURONNES = [
  ['Plateau', 'Médina', 'Gueule Tapée', 'Fass', 'Colobane', 'Rebeuss', 'Fann'],
  ['Point E', 'Mermoz', 'Sacré-Cœur', 'Liberté', 'Sicap', 'HLM', 'Grand Dakar', 'Dieuppeul', 'Castors', 'Amitié', 'Hann Bel-Air'],
  ['Grand Yoff', 'Parcelles Assainies', "Patte d'Oie", 'Cambérène', 'Scat Urbam', 'Mamelles', 'Ouest Foire', 'Nord Foire'],
  ['Ouakam', 'Yoff', 'Ngor', 'Almadies'],
];

// Index = écart entre couronnes. 0 = quartier voisin (même couronne).
const TARIFS = [1500, 2000, 2500, 3000];
const MEME_QUARTIER = 1000;

const HORS_ZONE = ['Pikine', 'Rufisque', 'Diamniadio', 'Thiès', 'Touba'];

const couronneDe = q => COURONNES.findIndex(c => c.includes(q));
const fcfa = n => n.toLocaleString('fr-FR').replace(/ | /g, ' ') + ' FCFA';
const sansAccents = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function prix(depart, arrivee) {
  if (HORS_ZONE.includes(depart) || HORS_ZONE.includes(arrivee)) return { horsZone: true };
  if (depart === arrivee) return { montant: MEME_QUARTIER };
  return { montant: TARIFS[Math.abs(couronneDe(depart) - couronneDe(arrivee))] };
}

function mentionneHorsZone(texte) {
  const t = sansAccents(texte);
  return HORS_ZONE.find(v => t.includes(sansAccents(v)));
}

function afficherPrix(output, depart, arrivee) {
  output.classList.remove('is-error');
  output.style.animation = 'none';
  void output.offsetWidth; // relance l'animation d'apparition
  output.style.animation = '';
  if (!depart || !arrivee) { output.textContent = ''; return null; }
  const r = prix(depart, arrivee);
  if (r.horsZone) {
    output.classList.add('is-error');
    output.textContent = 'Désolé, je ne livre pas à ' + HORS_ZONE.find(v => v === depart || v === arrivee) + '. Livraison à Dakar uniquement.';
    return null;
  }
  output.innerHTML = 'Prix estimé <strong>' + fcfa(r.montant) + '</strong>';
  return r.montant;
}

// Listes déroulantes des quartiers
const options = '<option value="">— Quartier —</option>'
  + COURONNES.flat().sort((a, b) => a.localeCompare(b, 'fr'))
    .map(q => `<option>${q}</option>`).join('')
  + '<optgroup label="Hors zone">' + HORS_ZONE.map(q => `<option>${q}</option>`).join('') + '</optgroup>';
document.querySelectorAll('.js-quartier').forEach(s => { s.innerHTML = options; });

document.getElementById('zones-list').innerHTML =
  COURONNES.flat().map(q => `<li>${q}</li>`).join('');

// Calculateur
const calcFrom = document.getElementById('calc-from');
const calcTo = document.getElementById('calc-to');
const calcResult = document.getElementById('calc-result');
const calcOrder = document.getElementById('calc-order');

function majCalc() {
  const montant = afficherPrix(calcResult, calcFrom.value, calcTo.value);
  if (!calcFrom.value || !calcTo.value) calcResult.textContent = "Choisissez le départ et l'arrivée";
  calcOrder.hidden = montant === null;
}
calcFrom.addEventListener('change', majCalc);
calcTo.addEventListener('change', majCalc);

// Pré-remplit le formulaire avec le trajet du calculateur
calcOrder.addEventListener('click', () => {
  formFrom.value = calcFrom.value;
  formTo.value = calcTo.value;
  majForm();
});

// Formulaire de commande → message WhatsApp
const form = document.getElementById('order-form');
const formFrom = document.getElementById('form-from');
const formTo = document.getElementById('form-to');
const formPrice = document.getElementById('form-price');
const formError = document.getElementById('form-error');

const majForm = () => afficherPrix(formPrice, formFrom.value, formTo.value);
formFrom.addEventListener('change', majForm);
formTo.addEventListener('change', majForm);

form.addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form));
  form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));

  const manquants = [...form.querySelectorAll('[required]')].filter(el => !el.value.trim());
  if (d.tel && d.tel.replace(/\D/g, '').length < 9) manquants.push(form.elements.tel);
  if (manquants.length) {
    manquants.forEach(el => el.classList.add('is-invalid'));
    formError.textContent = 'Merci de compléter les champs en rouge.';
    formError.hidden = false;
    manquants[0].focus();
    return;
  }

  const ville = mentionneHorsZone(d.adep + ' ' + d.aarr);
  const montant = majForm();
  if (montant === null || ville) {
    formError.textContent = `Désolé, je ne livre pas à ${ville || 'cette destination'}. Livraison à Dakar uniquement.`;
    formError.hidden = false;
    return;
  }
  formError.hidden = true;

  const message = [
    'Bonjour Borom Khaïra, nouvelle commande :',
    '',
    `👤 Nom : ${d.nom}`,
    `📞 Téléphone : ${d.tel}`,
    `📦 Type : ${d.type}`,
    `📍 Départ : ${d.qdep} – ${d.adep}`,
    `🏁 Arrivée : ${d.qarr} – ${d.aarr}`,
    d.details.trim() ? `📝 Détails : ${d.details.trim()}` : null,
    `💰 Prix estimé : ${fcfa(montant)}`,
  ].filter(l => l !== null).join('\n');

  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`, '_blank');
});

// Menu mobile
const menuBtn = document.querySelector('.menu-btn');
const menu = document.getElementById('menu');
menuBtn.addEventListener('click', () => {
  const ouvert = menu.classList.toggle('is-open');
  menuBtn.setAttribute('aria-expanded', ouvert);
});
menu.addEventListener('click', e => {
  if (e.target.tagName === 'A') {
    menu.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', false);
  }
});

document.getElementById('year').textContent = new Date().getFullYear();

// Apparition douce des blocs au défilement (décalage en cascade entre éléments voisins)
const blocs = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  blocs.forEach(el => {
    const freres = [...el.parentElement.children].filter(f => f.classList.contains('reveal'));
    el.style.setProperty('--delay', Math.min(freres.indexOf(el), 4) * 0.08 + 's');
  });
  const obs = new IntersectionObserver(entrees => {
    entrees.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); obs.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  blocs.forEach(el => obs.observe(el));
} else {
  blocs.forEach(el => el.classList.add('is-visible'));
}
