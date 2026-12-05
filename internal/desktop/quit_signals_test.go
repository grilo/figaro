package desktop

import (
	"os"
	"syscall"
	"testing"
)

// A second SIGTERM must reach the close gate like a second Alt+F4 does: the
// gate lets a repeated request through when the page never answered the first.
func TestEveryTerminationSignalAsksForAQuit(t *testing.T) {
	signals := make(chan os.Signal, 3)
	signals <- syscall.SIGTERM
	signals <- syscall.SIGTERM
	signals <- os.Interrupt
	close(signals)

	quits := 0
	forwardQuitSignals(signals, func() { quits++ })
	if quits != 3 {
		t.Fatalf("quit requests = %d, want one for each of the 3 signals", quits)
	}
}
