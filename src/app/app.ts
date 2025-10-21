import { Component, ElementRef, ViewChild, AfterViewInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MnistService } from './services/mnist.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app.html',
  styleUrls: ['./app.scss'],
})
export class App implements AfterViewInit {
  @ViewChild('pad') padRef!: ElementRef<HTMLCanvasElement>;
  private ctx!: CanvasRenderingContext2D;

  loading = signal(false);
  result = signal<number | null>(null);
  probs = signal<number[]>([]);
  invert = signal(false);
  drawing = false;

  constructor(private mnist: MnistService) {}

  ngAfterViewInit(): void {
    const c = this.padRef.nativeElement;
    this.ctx = c.getContext('2d')!;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.lineWidth = 18;
    this.ctx.strokeStyle = '#fff'; // trazo blanco
    this.clearPad();
  }

  clearPad() {
    const c = this.padRef.nativeElement;
    this.ctx.fillStyle = '#000'; // fondo negro
    this.ctx.fillRect(0, 0, c.width, c.height);
    this.ctx.beginPath();
    this.result.set(null);
    this.probs.set([]);
  }

  startDraw(e: MouseEvent | TouchEvent) {
    this.drawing = true;
    this.moveDraw(e);
  }
  endDraw() {
    this.drawing = false;
    this.ctx.beginPath();
  }
  moveDraw(e: MouseEvent | TouchEvent) {
    if (!this.drawing) return;
    const rect = this.padRef.nativeElement.getBoundingClientRect();
    const p = 'touches' in e ? e.touches[0] : (e as MouseEvent);
    const x = p.clientX - rect.left;
    const y = p.clientY - rect.top;
    this.ctx.lineTo(x, y);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
  }

  async predictFromPad() {
    this.loading.set(true);
    try {
      const { digit, probs } = await this.mnist.predict(this.padRef.nativeElement, this.invert());
      this.result.set(digit);
      this.probs.set(probs);
    } finally {
      this.loading.set(false);
    }
  }

  async onFileChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = async () => {
      const c = this.padRef.nativeElement;
      this.clearPad();
      const scale = Math.min(c.width / img.width, c.height / img.height);
      const w = img.width * scale,
        h = img.height * scale;
      const x = (c.width - w) / 2,
        y = (c.height - h) / 2;
      this.ctx.drawImage(img, x, y, w, h);
      URL.revokeObjectURL(url);
      await this.predictFromPad();
    };
    img.src = url;
  }
}
