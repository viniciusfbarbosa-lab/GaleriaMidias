const video = document.querySelector("#webcam");
const fotoCanvas = document.querySelector("#foto-canvas");
const feedback = document.querySelector("#feedback");
const audioCheckbox = document.querySelector("#audio");

const botaoLigar = document.querySelector("#ligar");
const botaoDesligar = document.querySelector("#desligar");
const botaoTirarFoto = document.querySelector("#tirar-foto");

const gravar = document.querySelector("#gravar");
const pausar = document.querySelector("#pausar");
const parar = document.querySelector("#parar");
const download = document.querySelector("#download");

const botaoNormal = document.querySelector("#normal");
const botaoAplicarFiltro = document.querySelector("#aplicarFiltro");
const botaoEspelho = document.querySelector("#espelho");

const modoSelect = document.querySelector("#modo");
const videoGravado = document.querySelector("#videogravado");
const imagemGravada = document.querySelector("#imagemgravada");

const controlesVideo = document.querySelector(".controles-video");
const cameraFeedDiv = document.querySelector("#camera-feed");

let stream;
let mediaRecorder;
let chunks = [];
let urlGravacao = null;

const limparFiltros = () => {
    video.classList.remove("preto-e-branco");
    video.classList.remove("espelho-ativo");
}

botaoNormal.addEventListener("click", () => {
    limparFiltros();
    feedback.textContent = "Filtros redefinidos para Normal.";
});

botaoAplicarFiltro.addEventListener("click", () => {
    video.classList.toggle("preto-e-branco");
    feedback.textContent = video.classList.contains("preto-e-branco") ? "Filtro P&B Ativo" : "Filtro P&B Desativado.";
});

botaoEspelho.addEventListener("click", () => {
    video.classList.toggle("espelho-ativo");
    feedback.textContent = video.classList.contains("espelho-ativo") ? "Espelho Ativo" : "Espelho Desativado.";
});

modoSelect.addEventListener("change", () => {
    const modo = modoSelect.value;
    
    botaoTirarFoto.style.display = 'none';
    controlesVideo.style.display = 'none';
    
    if (modo === 'foto') {
        botaoTirarFoto.style.display = 'inline-block';
        video.style.display = 'block';
        fotoCanvas.style.display = 'none';
    } else if (modo === 'video') {
        controlesVideo.style.display = 'inline-block';
        video.style.display = 'block';
        fotoCanvas.style.display = 'none';
    }
});

botaoLigar.addEventListener("click", async () => {
    const modo = modoSelect.value;
    if (!modo) {
        feedback.textContent = "Selecione o modo (Foto ou Vídeo) primeiro.";
        return;
    }

    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: modo === 'video' ? audioCheckbox.checked : false,
        });
        
        video.srcObject = stream;
        video.style.display = 'block';
        fotoCanvas.style.display = 'none'; 
        imagemGravada.style.display = 'none'; 
        videoGravado.style.display = 'none';

        if (urlGravacao) URL.revokeObjectURL(urlGravacao);

        if (modo === 'video') {
            mediaRecorder = new MediaRecorder(stream);
            
            mediaRecorder.ondataavailable = (e) => chunks.push(e.data);

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: "video/webm" });
                urlGravacao = URL.createObjectURL(blob);
                videoGravado.src = urlGravacao;
                videoGravado.style.display = 'block';
            };
        }

        feedback.textContent = `Câmera ligada no modo ${modo}.`;
    } catch (erro) {
        feedback.textContent = "Erro ao ligar câmera. Verifique permissões.";
        console.error(erro);
    }
});

botaoDesligar.addEventListener("click", () => {
    if (stream) stream.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    mediaRecorder = null;
    feedback.textContent = "Câmera desligada";
});

botaoTirarFoto.addEventListener("click", () => {
    if (!stream || modoSelect.value !== 'foto') {
        feedback.textContent = "Ligue a câmera no modo Foto para tirar a foto.";
        return;
    }

    const context = fotoCanvas.getContext('2d');
    
    fotoCanvas.width = video.videoWidth;
    fotoCanvas.height = video.videoHeight;
    
    context.filter = window.getComputedStyle(video).filter;
    const isMirrored = video.classList.contains('espelho-ativo');
    
    context.save();
    if (isMirrored) {
        context.translate(fotoCanvas.width, 0);
        context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, fotoCanvas.width, fotoCanvas.height);
    context.restore();

    const dataURL = fotoCanvas.toDataURL('image/png');
    
    imagemGravada.src = dataURL;
    imagemGravada.style.display = 'block';
    videoGravado.style.display = 'none';
    urlGravacao = dataURL;

    feedback.textContent = "Foto capturada!";
});

gravar.addEventListener("click", () => {
    if (!stream || modoSelect.value !== 'video' || !mediaRecorder) {
        feedback.textContent = "Ligue a câmera no modo Vídeo.";
        return;
    }
    if (mediaRecorder.state !== 'inactive') {
        feedback.textContent = "A gravação já está ativa ou pausada.";
        return;
    }
    
    chunks = [];
    videoGravado.src = '';

    if (urlGravacao) URL.revokeObjectURL(urlGravacao);
    
    mediaRecorder.start();
    feedback.textContent = "Gravando...";
});

pausar.addEventListener("click", () => {
    if (!mediaRecorder || modoSelect.value !== 'video') {
        feedback.textContent = "Inicie a gravação primeiro.";
        return;
    }

    if (mediaRecorder.state === 'recording') {
        mediaRecorder.pause();
        video.pause();
        feedback.textContent = "Gravação pausada.";
    } else if (mediaRecorder.state === 'paused') {
        mediaRecorder.resume();
        video.play();
        feedback.textContent = "Gravando...";
    } else {
        feedback.textContent = "A gravação não está ativa.";
    }
});

parar.addEventListener("click", () => {
    if (!mediaRecorder || mediaRecorder.state === 'inactive' || modoSelect.value !== 'video') {
        feedback.textContent = "Nenhuma gravação ativa para parar.";
        return;
    }
    
    if (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused') {
        mediaRecorder.stop();
        video.play();
        feedback.textContent = "Gravação parada. Processando...";
    }
});

download.addEventListener("click", () => {
    if (!urlGravacao) {
        feedback.textContent = "Nenhuma mídia finalizada para baixar.";
        return;
    }
    
    const a = document.createElement("a");
    a.href = urlGravacao;

    if (modoSelect.value === 'foto') {
        a.download = "foto.png";
    } else if (modoSelect.value === 'video') {
        a.download = "gravacao.webm";
    }
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
});