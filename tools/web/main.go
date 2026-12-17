// Ajedrez Scratchy SEA en el navegador: servidor local mínimo que lleva la web dentro (embed)
// y la abre en Chrome en http://localhost. Solo escucha en 127.0.0.1 (nadie de fuera puede entrar).
// Cerrar esta ventana apaga el juego.
package main

import (
	"embed"
	"fmt"
	"io/fs"
	"mime"
	"net"
	"net/http"
	"os/exec"
	"runtime"
	"time"
)

//go:embed all:www
var files embed.FS

func openBrowser(url string) {
	if runtime.GOOS != "windows" {
		_ = exec.Command("xdg-open", url).Start()
		return
	}
	// Chrome si está instalado; si no, el navegador por defecto.
	if exec.Command("cmd", "/c", "start", "", "chrome", url).Run() != nil {
		_ = exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	}
}

func main() {
	_ = mime.AddExtensionType(".wasm", "application/wasm")
	_ = mime.AddExtensionType(".js", "text/javascript")
	_ = mime.AddExtensionType(".svg", "image/svg+xml")
	www, _ := fs.Sub(files, "www")
	mux := http.NewServeMux()
	mux.Handle("/", http.FileServer(http.FS(www)))
	mux.HandleFunc("/{$}", func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, "/src/renderer/index.html", http.StatusFound)
	})

	// Puerto fijo para que el navegador recuerde tu Elo y tus skins; si está ocupado, prueba los siguientes.
	var ln net.Listener
	var err error
	port := 8765
	for ; port < 8780; port++ {
		if ln, err = net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port)); err == nil {
			break
		}
	}
	if err != nil {
		fmt.Println("No hay ningún puerto libre entre 8765 y 8779:", err)
		time.Sleep(10 * time.Second)
		return
	}
	url := fmt.Sprintf("http://localhost:%d/", port)
	fmt.Println("♞ Ajedrez Scratchy SEA")
	fmt.Println("   Jugando en", url)
	fmt.Println("   Deja esta ventana abierta mientras juegas. Ciérrala para salir.")
	go func() { time.Sleep(400 * time.Millisecond); openBrowser(url) }()
	if err := http.Serve(ln, mux); err != nil {
		fmt.Println("Error del servidor:", err)
		time.Sleep(10 * time.Second)
	}
}
