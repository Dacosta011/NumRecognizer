import { Injectable } from '@angular/core';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';

@Injectable({ providedIn: 'root' })
export class MnistService {
  private model?: tf.LayersModel;
  private ready = false;

  async load(): Promise<void> {
    if (this.ready && this.model) return;
    try {
      await tf.setBackend('webgl');
    } catch {}
    await tf.ready();
    this.model = await tf.loadLayersModel('/assets/mnist/model.json');
    this.ready = true;
  }

  async predict(
    el: HTMLCanvasElement | HTMLImageElement | ImageData,
    invert = false
  ): Promise<{ digit: number; probs: number[] }> {
    await this.load();

    const x = tf.tidy(() => {
      const src =
        el instanceof ImageData
          ? tf.browser.fromPixels(el, 1) // ← FIX
          : tf.browser.fromPixels(el as any, 1); // canvas/img

      const resized = tf.image.resizeBilinear(src, [28, 28]);
      let float = resized.toFloat().div(255);
      if (invert) float = tf.sub(1, float);
      return float.reshape([1, 28, 28, 1]);
    });

    const logits = this.model!.predict(x) as tf.Tensor;
    const probs = Array.from((await logits.data()) as Float32Array);
    const digit = (await logits.argMax(1).data())[0];

    tf.dispose([x, logits]);
    return { digit, probs };
  }
}
