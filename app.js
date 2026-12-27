const $ = id => document.getElementById(id);
const texto = $('texto');
let conSonido = true, audio;

// Golpe suave y amaderado: un roce filtrado más un tono grave
function sonar(esEnter) {
  if (!conSonido) return;
  audio = audio || new AudioContext();
  const t = audio.currentTime;

  function apagar(fuente, volumen, duracion, filtro) {
    const vol = audio.createGain();
    vol.gain.setValueAtTime(volumen, t);
    vol.gain.exponentialRampToValueAtTime(0.001, t + duracion);
    (filtro ? fuente.connect(filtro) : fuente).connect(vol).connect(audio.destination);
    fuente.start(t);
    fuente.stop(t + duracion);
  }

  const ruido = audio.createBufferSource();
  ruido.buffer = audio.createBuffer(1, audio.sampleRate * 0.06, audio.sampleRate);
  const datos = ruido.buffer.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = (Math.random() * 2 - 1) * (1 - i / datos.length) ** 3;
  const filtro = audio.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = 1500 + Math.random() * 700;
  apagar(ruido, 0.35, 0.06, filtro);

  const grave = audio.createOscillator();
  grave.frequency.value = 130 + Math.random() * 30;
  apagar(grave, 0.18, 0.08);

  if (esEnter) {                       // campanita suave
    const campana = audio.createOscillator();
    campana.frequency.value = 880;
    apagar(campana, 0.08, 0.9);
  }
}

// Dibuja el texto y deja la luz donde vas escribiendo
function actualizar() {
  $('letras').textContent = texto.value;
  $('rollo').scrollTop = $('rollo').scrollHeight;
  moverLuz();
  const n = (texto.value.match(/\p{L}/gu) || []).length;
  $('contador').textContent = n + (n === 1 ? ' letra' : ' letras');
  localStorage.setItem('tintaTexto', texto.value);
}
function moverLuz() {
  const x = $('cursor').getBoundingClientRect().left;
  $('haz').style.transform = `translateX(${x}px)`;
  $('rollo').style.setProperty('--x', x + 'px');
}

// Como en una máquina: siempre se escribe al final
const alFinal = () => texto.setSelectionRange(texto.value.length, texto.value.length);
function enfocar() { texto.focus({ preventScroll: true }); alFinal(); }

texto.addEventListener('input', actualizar);
texto.addEventListener('keydown', e => {
  alFinal();
  sonar(e.key === 'Enter');
});
$('hoja').addEventListener('click', enfocar);
window.addEventListener('resize', actualizar);

$('sonido').onclick = e => {
  conSonido = !conSonido;
  e.target.textContent = 'Sonido: ' + (conSonido ? 'sí' : 'no');
  enfocar();
};
$('descargar').onclick = () => {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([texto.value], { type: 'text/plain' }));
  enlace.download = 'mi-texto.txt';
  enlace.click();
  enfocar();
};
$('nueva').onclick = () => {
  if (confirm('¿Borrar esta hoja y empezar otra?')) {
    texto.value = '';
    actualizar();
  }
  enfocar();
};

texto.value = localStorage.getItem('tintaTexto') || '';
actualizar();
document.fonts.ready.then(actualizar);
enfocar();

// Detecta si subiste a leer
$('rollo').addEventListener('scroll', () => {
  const r = $('rollo');
  const distancia = r.scrollHeight - r.clientHeight - r.scrollTop;
  const leyendo = $('hoja').classList.contains('leyendo');
  // Márgenes distintos para entrar y salir, así no parpadea
  if (!leyendo && distancia > 20) $('hoja').classList.add('leyendo');
  else if (leyendo && distancia < 4) $('hoja').classList.remove('leyendo');
});

// Ajusta la altura cuando aparece el teclado del celular
function ajustarAlto() {
  const alto = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  document.documentElement.style.setProperty('--alto', alto + 'px');
  actualizar();
}
if (window.visualViewport) window.visualViewport.addEventListener('resize', ajustarAlto);
ajustarAlto();