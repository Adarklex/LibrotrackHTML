/* ============================================================
   Librotrack - Lógica de la interfaz (demostración)
   No hay base de datos: los datos de ejemplo viven en el
   navegador (localStorage) para mostrar que todo funciona.
   ============================================================ */

(function () {
    "use strict";

    /* ---------------------- Catálogo ---------------------- */

    var CATALOGO = [
        { id: 1, titulo: "Cien años de soledad", autor: "Gabriel García Márquez", categoria: "Novela", portada: "Imagenes/Cien-anos-de-Soledad-50-Aniversario-1141x1536.jpg" },
        { id: 2, titulo: "Don Quijote de la Mancha", autor: "Miguel de Cervantes", categoria: "Novela", portada: "Imagenes/portadas/quijote.jpg" },
        { id: 3, titulo: "El Principito", autor: "Antoine de Saint-Exupéry", categoria: "Novela", portada: "Imagenes/portadas/principito.jpg" },
        { id: 4, titulo: "1984", autor: "George Orwell", categoria: "Ciencia ficción", portada: "Imagenes/portadas/1984.jpg" },
        { id: 5, titulo: "Orgullo y prejuicio", autor: "Jane Austen", categoria: "Novela", portada: "Imagenes/portadas/orgullo.jpg" },
        { id: 6, titulo: "Rayuela", autor: "Julio Cortázar", categoria: "Novela", portada: "Imagenes/portadas/rayuela.jpg" },
        { id: 7, titulo: "Crónica de una muerte anunciada", autor: "Gabriel García Márquez", categoria: "Novela", portada: "Imagenes/portadas/cronica.jpg" },
        { id: 8, titulo: "Frankenstein", autor: "Mary Shelley", categoria: "Terror", portada: "Imagenes/portadas/frankestein.jpg" },
        { id: 9, titulo: "Sapiens: De animales a dioses", autor: "Yuval Noah Harari", categoria: "Historia", portada: "Imagenes/portadas/sapiens.jpg" },
        { id: 10, titulo: "Clean Code", autor: "Robert C. Martin", categoria: "Tecnología", portada: "Imagenes/portadas/clean-code.jpg" }
    ];

    var CLAVE_PRESTAMOS = "librotrack-prestamos";
    var CLAVE_AUDIO = "librotrack-audio";
    var CLAVE_PERFIL = "librotrack-perfil";

    /* ---------------------- Utilidades ---------------------- */

    var almacen = {
        get: function (clave) {
            try {
                return window.localStorage.getItem(clave);
            } catch (e) {
                return null;
            }
        },
        set: function (clave, valor) {
            try {
                window.localStorage.setItem(clave, valor);
            } catch (e) {
                /* almacenamiento no disponible */
            }
        },
        remove: function (clave) {
            try {
                window.localStorage.removeItem(clave);
            } catch (e) {
                /* almacenamiento no disponible */
            }
        }
    };

    function esc(valor) {
        return String(valor == null ? "" : valor).replace(/[&<>"']/g, function (caracter) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[caracter];
        });
    }

    function normalizar(texto) {
        return String(texto || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function fechaISO(fecha) {
        var pad = function (n) {
            return String(n).padStart(2, "0");
        };
        return fecha.getFullYear() + "-" + pad(fecha.getMonth() + 1) + "-" + pad(fecha.getDate());
    }

    function hoyISO() {
        return fechaISO(new Date());
    }

    function sumarDias(iso, dias) {
        var fecha = new Date(iso + "T00:00:00");
        fecha.setDate(fecha.getDate() + dias);
        return fechaISO(fecha);
    }

    function formatoFecha(iso) {
        if (!iso || typeof iso !== "string") {
            return "—";
        }
        var partes = iso.split("-");
        if (partes.length !== 3) {
            return iso;
        }
        return partes[2] + "/" + partes[1] + "/" + partes[0];
    }

    function nuevoId() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return window.crypto.randomUUID();
        }
        return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
    }

    function aviso(mensaje) {
        if (window.M && typeof window.M.toast === "function") {
            window.M.toast({ html: esc(mensaje), displayLength: 3200 });
        } else {
            window.alert(mensaje);
        }
    }

    function buscarLibro(id) {
        for (var i = 0; i < CATALOGO.length; i += 1) {
            if (CATALOGO[i].id === Number(id)) {
                return CATALOGO[i];
            }
        }
        return null;
    }

    /* ---------------------- Préstamos (datos) ---------------------- */

    function datosDeEjemplo() {
        var hoy = hoyISO();
        return [
            { id: nuevoId(), libroId: 1, usuario: "Ana Torres", prestamo: sumarDias(hoy, -10), devolucion: sumarDias(hoy, -3), devuelto: false },
            { id: nuevoId(), libroId: 4, usuario: "Carlos Pérez", prestamo: sumarDias(hoy, -5), devolucion: sumarDias(hoy, 9), devuelto: false },
            { id: nuevoId(), libroId: 3, usuario: "María Gómez", prestamo: sumarDias(hoy, -20), devolucion: sumarDias(hoy, -6), devuelto: true }
        ];
    }

    function guardarPrestamos(prestamos) {
        almacen.set(CLAVE_PRESTAMOS, JSON.stringify(prestamos));
    }

    function cargarPrestamos() {
        var crudo = almacen.get(CLAVE_PRESTAMOS);
        if (crudo) {
            try {
                var lista = JSON.parse(crudo);
                if (Array.isArray(lista)) {
                    return lista.filter(function (p) {
                        return p && typeof p.libroId === "number";
                    });
                }
            } catch (e) {
                /* datos corruptos: se regeneran */
            }
        }
        var ejemplo = datosDeEjemplo();
        guardarPrestamos(ejemplo);
        return ejemplo;
    }

    function libroPrestado(prestamos, libroId) {
        return prestamos.some(function (p) {
            return p.libroId === Number(libroId) && !p.devuelto;
        });
    }

    function estadoPrestamo(prestamo) {
        if (prestamo.devuelto) {
            return { clase: "devuelto", texto: "Devuelto" };
        }
        if (prestamo.devolucion < hoyISO()) {
            return { clase: "vencido", texto: "Vencido" };
        }
        return { clase: "activo", texto: "Activo" };
    }

    /* ---------------------- Navegación ---------------------- */

    function iniciarNavegacion() {
        if (!window.M || typeof window.M.Sidenav !== "function") {
            return;
        }
        var elementos = document.querySelectorAll(".sidenav");
        Array.prototype.forEach.call(elementos, function (elemento) {
            if (!window.M.Sidenav.getInstance(elemento)) {
                window.M.Sidenav.init(elemento, { edge: "left" });
            }
        });
    }

    /* ---------------------- Reproductor de audio ---------------------- */

    function iniciarAudio() {
        var audio = document.getElementById("audio-fondo");
        if (!audio) {
            return;
        }

        var boton = document.getElementById("rep-play");
        var icono = document.getElementById("rep-icono");
        var progreso = document.getElementById("rep-progreso");
        var actual = document.getElementById("rep-actual");
        var duracion = document.getElementById("rep-duracion");
        var volumen = document.getElementById("rep-volumen");
        var guardado = {};

        try {
            guardado = JSON.parse(almacen.get(CLAVE_AUDIO) || "{}") || {};
        } catch (e) {
            guardado = {};
        }

        var volumenInicial = typeof guardado.volumen === "number" ? guardado.volumen : 0.5;
        audio.volume = Math.min(1, Math.max(0, volumenInicial));
        if (volumen) {
            volumen.value = String(audio.volume);
        }

        function dosDigitos(numero) {
            return numero < 10 ? "0" + numero : String(numero);
        }

        function tiempoTexto(segundos) {
            if (!isFinite(segundos) || segundos < 0) {
                return "0:00";
            }
            var total = Math.floor(segundos);
            return Math.floor(total / 60) + ":" + dosDigitos(total % 60);
        }

        function pintarTiempo() {
            if (actual) {
                actual.textContent = tiempoTexto(audio.currentTime);
            }
            if (duracion) {
                duracion.textContent = tiempoTexto(audio.duration);
            }
            if (progreso && isFinite(audio.duration) && audio.duration > 0) {
                progreso.value = String((audio.currentTime / audio.duration) * 100);
            }
        }

        function restaurarPosicion() {
            if (typeof guardado.tiempo === "number" && isFinite(guardado.tiempo) && guardado.tiempo > 0) {
                if (!isFinite(audio.duration) || guardado.tiempo < audio.duration - 1) {
                    try {
                        audio.currentTime = guardado.tiempo;
                    } catch (e) {
                        /* posición no disponible */
                    }
                }
            }
            pintarTiempo();
        }

        audio.addEventListener("loadedmetadata", restaurarPosicion);
        if (audio.readyState >= 1) {
            restaurarPosicion();
        }

        if (boton && icono) {
            boton.addEventListener("click", function () {
                if (audio.paused) {
                    var intento = audio.play();
                    if (intento && typeof intento.catch === "function") {
                        intento.catch(function () {
                            aviso("Pulsa de nuevo para reproducir la música.");
                        });
                    }
                } else {
                    audio.pause();
                }
            });
        }

        audio.addEventListener("play", function () {
            if (icono) {
                icono.textContent = "pause";
            }
            if (boton) {
                boton.setAttribute("aria-label", "Pausar música de fondo");
            }
        });

        audio.addEventListener("pause", function () {
            if (icono) {
                icono.textContent = "play_arrow";
            }
            if (boton) {
                boton.setAttribute("aria-label", "Reproducir música de fondo");
            }
        });

        audio.addEventListener("ended", function () {
            if (icono) {
                icono.textContent = "play_arrow";
            }
        });

        audio.addEventListener("timeupdate", pintarTiempo);

        if (progreso) {
            progreso.addEventListener("input", function () {
                if (isFinite(audio.duration) && audio.duration > 0) {
                    audio.currentTime = (Number(progreso.value) / 100) * audio.duration;
                    pintarTiempo();
                }
            });
        }

        if (volumen) {
            volumen.addEventListener("input", function () {
                var valor = Number(volumen.value);
                audio.volume = Math.min(1, Math.max(0, valor));
                guardarEstadoAudio(true);
            });
        }

        function guardarEstadoAudio(soloVolumen) {
            var estado = {
                volumen: audio.volume,
                tiempo: soloVolumen ? guardado.tiempo || 0 : audio.currentTime
            };
            if (!soloVolumen) {
                guardado.tiempo = audio.currentTime;
            }
            almacen.set(CLAVE_AUDIO, JSON.stringify(estado));
        }

        var ultimoGuardado = 0;
        audio.addEventListener("timeupdate", function () {
            var ahora = Date.now();
            if (ahora - ultimoGuardado > 1500) {
                ultimoGuardado = ahora;
                guardarEstadoAudio(false);
            }
        });

        window.addEventListener("pagehide", function () {
            guardarEstadoAudio(false);
        });
    }

    /* ---------------------- Búsqueda de libros ---------------------- */

    function iniciarBusqueda() {
        var contenedor = document.getElementById("resultados");
        if (!contenedor) {
            return;
        }

        var entradaTitulo = document.getElementById("f-titulo");
        var entradaAutor = document.getElementById("f-autor");
        var seleccionCategoria = document.getElementById("f-categoria");
        var contador = document.getElementById("contador-resultados");
        var botonLimpiar = document.getElementById("limpiar-filtros");
        var prestamos = cargarPrestamos();

        function plantillaLibro(libro) {
            var prestado = libroPrestado(prestamos, libro.id);
            var chipDisponibilidad = prestado
                ? '<span class="chip chip-prestado">Prestado</span>'
                : '<span class="chip chip-disponible">Disponible</span>';
            var accion = prestado
                ? '<span class="btn-disabled">No disponible</span>'
                : '<a class="btn waves-effect waves-light" href="Prestamos.html?libro=' + libro.id + '">Solicitar préstamo</a>';

            return (
                '<div class="col s12 m6 l4">' +
                '<div class="card libro-card">' +
                '<img class="libro-portada" src="' + esc(libro.portada) + '" alt="Portada de ' + esc(libro.titulo) + '" loading="lazy">' +
                '<div class="card-content">' +
                '<h3 class="libro-titulo">' + esc(libro.titulo) + "</h3>" +
                '<p class="libro-autor">' + esc(libro.autor) + "</p>" +
                '<div class="libro-chips">' +
                '<span class="chip chip-categoria">' + esc(libro.categoria) + "</span>" +
                chipDisponibilidad +
                "</div>" +
                '<div class="libro-acciones">' + accion + "</div>" +
                "</div></div></div>"
            );
        }

        function renderizar() {
            var titulo = normalizar(entradaTitulo ? entradaTitulo.value : "");
            var autor = normalizar(entradaAutor ? entradaAutor.value : "");
            var categoria = seleccionCategoria ? seleccionCategoria.value : "";

            var lista = CATALOGO.filter(function (libro) {
                return (
                    normalizar(libro.titulo).indexOf(titulo) !== -1 &&
                    normalizar(libro.autor).indexOf(autor) !== -1 &&
                    (!categoria || libro.categoria === categoria)
                );
            });

            if (contador) {
                contador.textContent = lista.length === 1 ? "1 libro encontrado" : lista.length + " libros encontrados";
            }

            if (!lista.length) {
                contenedor.innerHTML =
                    '<div class="col s12"><div class="card"><div class="card-content sin-resultados">' +
                    '<i class="material-icons">search_off</i>' +
                    "<p>No encontramos libros con esos filtros. Prueba con otro título, autor o categoría.</p>" +
                    "</div></div></div>";
                return;
            }

            contenedor.innerHTML = lista.map(plantillaLibro).join("");
        }

        if (entradaTitulo) {
            entradaTitulo.addEventListener("input", renderizar);
        }
        if (entradaAutor) {
            entradaAutor.addEventListener("input", renderizar);
        }
        if (seleccionCategoria) {
            seleccionCategoria.addEventListener("change", renderizar);
        }
        if (botonLimpiar) {
            botonLimpiar.addEventListener("click", function () {
                if (entradaTitulo) {
                    entradaTitulo.value = "";
                }
                if (entradaAutor) {
                    entradaAutor.value = "";
                }
                if (seleccionCategoria) {
                    seleccionCategoria.value = "";
                }
                renderizar();
            });
        }

        renderizar();
    }

    /* ---------------------- Ingreso ---------------------- */

    function iniciarIngreso() {
        var formulario = document.getElementById("form-ingreso");
        if (!formulario) {
            return;
        }

        var correo = document.getElementById("email");
        var contrasena = document.getElementById("password");
        var rol = document.getElementById("rol");
        var botonVer = document.getElementById("ver-password");

        if (botonVer && contrasena) {
            botonVer.addEventListener("click", function () {
                var visible = contrasena.getAttribute("type") === "text";
                contrasena.setAttribute("type", visible ? "password" : "text");
                var icono = botonVer.querySelector(".material-icons");
                if (icono) {
                    icono.textContent = visible ? "visibility" : "visibility_off";
                }
                botonVer.setAttribute("aria-label", visible ? "Mostrar contraseña" : "Ocultar contraseña");
            });
        }

        formulario.addEventListener("submit", function (evento) {
            evento.preventDefault();

            var valorRol = rol ? rol.value : "";
            var valorCorreo = correo ? correo.value.trim() : "";
            var valorContrasena = contrasena ? contrasena.value : "";

            if (!valorRol) {
                aviso("Selecciona tu rol para ingresar.");
                if (rol) {
                    rol.focus();
                }
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valorCorreo)) {
                aviso("Escribe un correo electrónico válido.");
                if (correo) {
                    correo.focus();
                }
                return;
            }
            if (valorContrasena.length < 6) {
                aviso("La contraseña debe tener al menos 6 caracteres.");
                if (contrasena) {
                    contrasena.focus();
                }
                return;
            }

            var nombre = valorCorreo.split("@")[0];
            almacen.set(CLAVE_PERFIL, JSON.stringify({ rol: valorRol, correo: valorCorreo, nombre: nombre }));
            aviso("Bienvenido(a), " + valorRol + ". Ingreso de demostración correcto.");
        });
    }

    /* ---------------------- Registro ---------------------- */

    function iniciarRegistro() {
        var formulario = document.getElementById("form-registro");
        if (!formulario) {
            return;
        }

        var fechaNacimiento = document.getElementById("birthdate");
        if (fechaNacimiento) {
            fechaNacimiento.max = hoyISO();
        }

        formulario.addEventListener("submit", function (evento) {
            evento.preventDefault();

            var nombres = document.getElementById("name");
            var correo = document.getElementById("email");
            var contrasena = document.getElementById("password");
            var confirmacion = document.getElementById("password2");
            var terminos = document.getElementById("terminos");
            var escolaridad = formulario.querySelector('input[name="escolaridad"]:checked');

            if (!nombres || nombres.value.trim().length < 3) {
                aviso("Escribe tus nombres y apellidos.");
                if (nombres) {
                    nombres.focus();
                }
                return;
            }
            if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.value.trim())) {
                aviso("Escribe un correo electrónico válido.");
                if (correo) {
                    correo.focus();
                }
                return;
            }
            if (!contrasena || contrasena.value.length < 8) {
                aviso("La contraseña debe tener al menos 8 caracteres.");
                if (contrasena) {
                    contrasena.focus();
                }
                return;
            }
            if (!confirmacion || confirmacion.value !== contrasena.value) {
                aviso("Las contraseñas no coinciden.");
                if (confirmacion) {
                    confirmacion.focus();
                }
                return;
            }
            if (!escolaridad) {
                aviso("Selecciona tu nivel de escolaridad.");
                return;
            }
            if (!terminos || !terminos.checked) {
                aviso("Debes aceptar los términos y condiciones.");
                return;
            }

            aviso("Registro de demostración guardado correctamente. ¡Bienvenido(a) a Librotrack!");
            formulario.reset();
            if (fechaNacimiento) {
                fechaNacimiento.max = hoyISO();
            }
        });
    }

    /* ---------------------- Préstamos ---------------------- */

    function iniciarPrestamos() {
        var formulario = document.getElementById("form-prestamo");
        if (!formulario) {
            return;
        }

        var seleccionLibro = document.getElementById("plibro");
        var entradaUsuario = document.getElementById("pusuario");
        var entradaPrestamo = document.getElementById("pfecha");
        var entradaDevolucion = document.getElementById("pdevolucion");
        var cuerpoTabla = document.getElementById("cuerpo-tabla");
        var numeroActivos = document.getElementById("num-activos");
        var numeroVencidos = document.getElementById("num-vencidos");
        var numeroDevueltos = document.getElementById("num-devueltos");
        var botonRestablecer = document.getElementById("restablecer");

        var prestamos = cargarPrestamos();
        var hoy = hoyISO();

        var perfil = null;
        try {
            perfil = JSON.parse(almacen.get(CLAVE_PERFIL) || "null");
        } catch (e) {
            perfil = null;
        }

        function rellenarFechas() {
            if (entradaPrestamo) {
                entradaPrestamo.value = hoyISO();
            }
            if (entradaDevolucion) {
                entradaDevolucion.value = sumarDias(hoyISO(), 14);
                entradaDevolucion.min = hoyISO();
            }
        }

        function opcionesLibros() {
            if (!seleccionLibro) {
                return;
            }
            var valorActual = seleccionLibro.value;
            var opciones = ['<option value="" disabled' + (valorActual ? "" : " selected") + ">Selecciona un libro del catálogo</option>"];

            CATALOGO.forEach(function (libro) {
                var prestado = libroPrestado(prestamos, libro.id);
                opciones.push(
                    '<option value="' + libro.id + '"' + (prestado ? " disabled" : "") + ">" +
                    esc(libro.titulo) + " — " + esc(libro.autor) + (prestado ? " (prestado)" : "") +
                    "</option>"
                );
            });

            seleccionLibro.innerHTML = opciones.join("");
            if (valorActual && !libroPrestado(prestamos, valorActual)) {
                seleccionLibro.value = valorActual;
            }
        }

        function plantillaFila(prestamo) {
            var libro = buscarLibro(prestamo.libroId);
            var estado = estadoPrestamo(prestamo);
            var titulo = libro ? libro.titulo : "Libro no disponible";
            var autor = libro ? libro.autor : "";
            var portada = libro ? libro.portada : "";

            var accionDevolver = prestamo.devuelto
                ? ""
                : '<button type="button" class="btn-small btn-devolver" data-accion="devolver" data-id="' + esc(prestamo.id) + '">Devolver</button>';

            return (
                "<tr>" +
                "<td><div class=\"libro-celda\">" +
                (portada ? '<img class="mini-portada" src="' + esc(portada) + '" alt="Portada de ' + esc(titulo) + '" loading="lazy">' : "") +
                "<div><strong>" + esc(titulo) + '</strong><span class="autor-mini">' + esc(autor) + "</span></div>" +
                "</div></td>" +
                "<td>" + esc(prestamo.usuario) + "</td>" +
                "<td>" + formatoFecha(prestamo.prestamo) + "</td>" +
                "<td>" + formatoFecha(prestamo.devolucion) + "</td>" +
                '<td><span class="chip-estado ' + estado.clase + '">' + estado.texto + "</span></td>" +
                '<td><div class="acciones">' + accionDevolver +
                '<button type="button" class="btn-small btn-eliminar" data-accion="eliminar" data-id="' + esc(prestamo.id) + '">Eliminar</button>' +
                "</div></td>" +
                "</tr>"
            );
        }

        function renderizar() {
            var activos = 0;
            var vencidos = 0;
            var devueltos = 0;

            prestamos.forEach(function (prestamo) {
                var estado = estadoPrestamo(prestamo);
                if (estado.clase === "devuelto") {
                    devueltos += 1;
                } else if (estado.clase === "vencido") {
                    vencidos += 1;
                } else {
                    activos += 1;
                }
            });

            if (numeroActivos) {
                numeroActivos.textContent = String(activos);
            }
            if (numeroVencidos) {
                numeroVencidos.textContent = String(vencidos);
            }
            if (numeroDevueltos) {
                numeroDevueltos.textContent = String(devueltos);
            }

            if (!cuerpoTabla) {
                return;
            }

            if (!prestamos.length) {
                cuerpoTabla.innerHTML = '<tr><td class="tabla-vacia" colspan="6">Todavía no hay préstamos registrados. Usa el formulario para agregar el primero.</td></tr>';
                return;
            }

            var ordenados = prestamos.slice().sort(function (a, b) {
                return String(b.prestamo).localeCompare(String(a.prestamo));
            });
            cuerpoTabla.innerHTML = ordenados.map(plantillaFila).join("");
        }

        function refrescar() {
            guardarPrestamos(prestamos);
            opcionesLibros();
            renderizar();
        }

        if (entradaPrestamo && entradaDevolucion) {
            entradaPrestamo.addEventListener("change", function () {
                if (!entradaPrestamo.value) {
                    return;
                }
                entradaDevolucion.min = entradaPrestamo.value;
                if (!entradaDevolucion.value || entradaDevolucion.value < entradaPrestamo.value) {
                    entradaDevolucion.value = sumarDias(entradaPrestamo.value, 14);
                }
            });
        }

        formulario.addEventListener("submit", function (evento) {
            evento.preventDefault();

            var libroId = seleccionLibro ? Number(seleccionLibro.value) : 0;
            var usuario = entradaUsuario ? entradaUsuario.value.trim() : "";
            var fechaPrestamo = entradaPrestamo ? entradaPrestamo.value : "";
            var fechaDevolucion = entradaDevolucion ? entradaDevolucion.value : "";

            if (!libroId || !buscarLibro(libroId)) {
                aviso("Selecciona el libro que se va a prestar.");
                if (seleccionLibro) {
                    seleccionLibro.focus();
                }
                return;
            }
            if (libroPrestado(prestamos, libroId)) {
                aviso("Ese libro ya se encuentra en préstamo. Registra primero la devolución.");
                return;
            }
            if (usuario.length < 3) {
                aviso("Escribe el nombre del usuario que recibe el libro.");
                if (entradaUsuario) {
                    entradaUsuario.focus();
                }
                return;
            }
            if (!fechaPrestamo || !fechaDevolucion) {
                aviso("Completa las fechas de préstamo y devolución.");
                return;
            }
            if (fechaDevolucion < fechaPrestamo) {
                aviso("La fecha de devolución no puede ser anterior a la del préstamo.");
                if (entradaDevolucion) {
                    entradaDevolucion.focus();
                }
                return;
            }

            prestamos.push({
                id: nuevoId(),
                libroId: libroId,
                usuario: usuario,
                prestamo: fechaPrestamo,
                devolucion: fechaDevolucion,
                devuelto: false
            });

            guardarPrestamos(prestamos);
            opcionesLibros();
            renderizar();

            if (seleccionLibro) {
                seleccionLibro.value = "";
            }
            if (entradaUsuario) {
                entradaUsuario.value = "";
            }
            rellenarFechas();
            aviso("Préstamo registrado correctamente.");
        });

        if (cuerpoTabla) {
            cuerpoTabla.addEventListener("click", function (evento) {
                var boton = evento.target.closest ? evento.target.closest("button[data-accion]") : null;
                if (!boton) {
                    return;
                }
                var id = boton.getAttribute("data-id");
                var accion = boton.getAttribute("data-accion");

                if (accion === "devolver") {
                    prestamos = prestamos.map(function (prestamo) {
                        if (String(prestamo.id) === String(id)) {
                            var copia = Object.assign({}, prestamo);
                            copia.devuelto = true;
                            return copia;
                        }
                        return prestamo;
                    });
                    aviso("Devolución registrada. El libro vuelve a estar disponible.");
                } else if (accion === "eliminar") {
                    prestamos = prestamos.filter(function (prestamo) {
                        return String(prestamo.id) !== String(id);
                    });
                    aviso("Préstamo eliminado del listado.");
                }

                refrescar();
            });
        }

        if (botonRestablecer) {
            botonRestablecer.addEventListener("click", function () {
                if (window.confirm("¿Restablecer los préstamos de ejemplo? Se perderán los cambios que hayas hecho.")) {
                    prestamos = datosDeEjemplo();
                    refrescar();
                    rellenarFechas();
                    if (entradaUsuario) {
                        entradaUsuario.value = "";
                    }
                    aviso("Datos de ejemplo restablecidos.");
                }
            });
        }

        /* Libro preseleccionado desde la página de búsqueda */
        var parametros = new URLSearchParams(window.location.search);
        var libroSolicitado = Number(parametros.get("libro"));

        rellenarFechas();
        opcionesLibros();

        if (libroSolicitado && buscarLibro(libroSolicitado)) {
            if (libroPrestado(prestamos, libroSolicitado)) {
                aviso("Ese libro ya está prestado. Puedes elegir otro del catálogo.");
            } else if (seleccionLibro) {
                seleccionLibro.value = String(libroSolicitado);
            }
        }

        if (entradaUsuario && perfil && perfil.nombre) {
            entradaUsuario.value = String(perfil.nombre);
        }

        renderizar();
    }

    /* ---------------------- Arranque ---------------------- */

    document.addEventListener("DOMContentLoaded", function () {
        iniciarNavegacion();
        iniciarAudio();
        iniciarBusqueda();
        iniciarIngreso();
        iniciarRegistro();
        iniciarPrestamos();
    });
})();
