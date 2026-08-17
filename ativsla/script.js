const API = "https://nowplace.onrender.com";

let stream;
let tipoFoto = "ambiente";

let fotoAmbiente;
let fotoSelfie;

let latitude;
let longitude;


// ============================
// CÂMERA
// ============================

async function abrirCamera() {

    stream = await navigator.mediaDevices.getUserMedia({
        video: {
            facingMode:
                tipoFoto === "ambiente"
                    ? "environment"
                    : "user"
        }
    });

    document.getElementById("video").srcObject = stream;

    document.getElementById("camera").style.display = "block";
}


// Primeiro: ambiente

function tirarAmbiente() {

    tipoFoto = "ambiente";

    abrirCamera();

}


// ============================
// TIRAR FOTO
// ============================

function tirarFoto() {

    const video = document.getElementById("video");

    const canvas = document.getElementById("canvas");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    canvas
        .getContext("2d")
        .drawImage(
            video,
            0,
            0
        );

    const foto =
        canvas.toDataURL("image/jpeg");


    if (tipoFoto === "ambiente") {

        fotoAmbiente = foto;

        document.getElementById("ambiente").src =
            foto;

        // Agora selfie

        pararCamera();

        tipoFoto = "selfie";

        abrirCamera();

    } else {

        fotoSelfie = foto;

        document.getElementById("selfie").src =
            foto;

        pararCamera();

        document.getElementById("camera").style.display =
            "none";

        pegarLocalizacao();

    }

}


// ============================
// PARAR CÂMERA
// ============================

function pararCamera() {

    if (stream) {

        stream
            .getTracks()
            .forEach(track => track.stop());

    }

}


// ============================
// GEOLOCALIZAÇÃO
// ============================

function pegarLocalizacao() {

    document.getElementById("local").innerText =
        "📍 Pegando localização...";


    navigator.geolocation.getCurrentPosition(
        posicao => {

            latitude =
                posicao.coords.latitude;

            longitude =
                posicao.coords.longitude;


            document.getElementById("local").innerText =
                `📍 Localização capturada!
                (${latitude.toFixed(5)},
                ${longitude.toFixed(5)})`;


            document.getElementById("publicar").disabled =
                false;

        },

        () => {

            document.getElementById("local").innerText =
                "❌ Não foi possível pegar a localização.";

        }
    );

}


// ============================
// PUBLICAR
// ============================

async function publicar() {

    const usuario =
        document.getElementById("usuario").value;

    const legenda =
        document.getElementById("legenda").value;


    if (!usuario) {

        alert("Digite seu nome.");

        return;
    }


    const dados = {

        usuario: usuario,

        fotoAmbiente: fotoAmbiente,

        fotoSelfie: fotoSelfie,

        lat: latitude,

        lng: longitude,

        legenda: legenda

    };


    document.getElementById("mensagem").innerText =
        "📤 Publicando...";


    const resposta =
        await fetch(
            `${API}/api/posts`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify(dados)
            }
        );


    if (!resposta.ok) {

        document.getElementById("mensagem").innerText =
            "❌ Erro ao publicar.";

        return;
    }


    const post =
        await resposta.json();


    // Guarda o horário do Now

    localStorage.setItem(
        "ultimoNow",
        new Date().toISOString()
    );


    document.getElementById("mensagem").innerText =
        "✅ Now publicado!";


    if (post.endereco) {

        document.getElementById("local").innerText =
            `📍 ${post.endereco}`;

    }

}


// ============================
// VERIFICAR 24 HORAS
// ============================

function podeVerNows() {

    const ultimo =
        localStorage.getItem("ultimoNow");


    if (!ultimo) {

        return false;

    }


    const agora =
        new Date();

    const data =
        new Date(ultimo);


    const horas =
        (agora - data) /
        (1000 * 60 * 60);


    return horas <= 24;

}


// ============================
// BUSCAR NOWS
// ============================

async function buscarNows() {

    if (!podeVerNows()) {

        document.getElementById("mensagem").innerText =
            "🔒 Publique um Now nas últimas 24h para ver os Nows.";

        return;
    }


    const usuario =
        document.getElementById("usuario").value;


    if (!latitude) {

        navigator.geolocation.getCurrentPosition(
            posicao => {

                latitude =
                    posicao.coords.latitude;

                longitude =
                    posicao.coords.longitude;

                buscarNows();

            }
        );

        return;

    }


    const parametros =
        new URLSearchParams({

            usuario: usuario,

            lat: latitude,

            lng: longitude,

            raioKm: 5

        });


    const resposta =
        await fetch(
            `${API}/api/posts?${parametros}`
        );


    if (resposta.status === 403) {

        document.getElementById("mensagem").innerText =
            "🔒 Você precisa publicar um Now.";

        return;
    }


    const nows =
        await resposta.json();


    mostrarNows(nows);

}


// ============================
// MOSTRAR NOWS
// ============================

function mostrarNows(nows) {

    const area =
        document.getElementById("nows");


    area.innerHTML = "";


    nows.forEach(now => {

        const card =
            document.createElement("div");

        card.className = "card";


        card.innerHTML = `

            <h3>@${now.usuario}</h3>

            <p>
                📍 ${now.endereco}
            </p>

            <div
                class="fotos-now"
                draggable="true"
            >

                <img
                    class="ambiente"
                    src="${now.fotoAmbiente}"
                >

                <img
                    class="selfie"
                    src="${now.fotoSelfie}"
                >

            </div>

            <p>
                ${now.legenda || ""}
            </p>

            <small>
                ${new Date(now.criadoEm).toLocaleString()}
            </small>

        `;


        const fotos =
            card.querySelector(".fotos-now");


        // ============================
        // DRAG AND DROP
        // ============================

        fotos.addEventListener(
            "dragend",
            () => {

                fotos.classList.toggle(
                    "trocado"
                );

            }
        );


        area.appendChild(card);

    });

}