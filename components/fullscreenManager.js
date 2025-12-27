export class FullscreenManager {
  constructor() {
    this.isFullscreen = false;
  }

  toggle() {
    if (!this.isFullscreen) {
      this.enter();
    } else {
      this.exit();
    }
  }

  enter() {
    const elem = document.documentElement;
    
    if (elem.requestFullscreen) {
      elem.requestFullscreen();
    } else if (elem.webkitRequestFullscreen) {
      elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
      elem.msRequestFullscreen();
    }
    
    this.isFullscreen = true;
    document.body.classList.add('fullscreen-mode');
  }

  exit() {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    } else if (document.msExitFullscreen) {
      document.msExitFullscreen();
    }
    
    this.isFullscreen = false;
    document.body.classList.remove('fullscreen-mode');
  }
}

export default FullscreenManager;
