---
"timothyjoh-skills": minor
---

tts-voice: `--cuda` renders Chatterbox on an NVIDIA GPU, or on an AMD GPU through a ROCm build of PyTorch. It uses a second venv, `.venv-cuda` (or `CHATTERBOX_CUDA_PYTHON`), because AMD's ROCm build is unusably slow on CPU; the skill has the setup commands. On a Radeon 8060S a batch rendered nearly 3 times faster than on the same machine's CPU. On `--cuda` the decoder runs in half precision (`CHATTERBOX_FLOW_FP32=1` turns that off), and on ROCm MIOpen is switched off. storytime (`--cuda`) and narrate-doc (`--device cuda`) pass the option through. The runner now writes WAVs with `soundfile`, since `torchaudio.save` needs TorchCodec from torchaudio 2.9 on.
