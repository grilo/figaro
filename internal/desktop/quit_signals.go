package desktop

import (
	"os"
	"os/signal"
	"syscall"
)

// forwardQuitSignals asks for a quit on every termination signal. Wails' own
// handler acts on the first signal only and swallows the rest, so a quit the
// close gate held could never be asked again from outside the window.
func forwardQuitSignals(signals <-chan os.Signal, quit func()) {
	for range signals {
		quit()
	}
}

// listenForQuitSignals routes SIGINT and SIGTERM to quit for the rest of the
// process. Until it is called they keep their default effect and end it.
func listenForQuitSignals(quit func()) {
	signals := make(chan os.Signal, 1)
	signal.Notify(signals, os.Interrupt, syscall.SIGTERM)
	go forwardQuitSignals(signals, quit)
}
