# MAX - AI Study Timer

**MAX** is a smart, interactive study companion that helps you stay focused using computer vision. It tracks your presence and attention via your webcam, alerting you if you get distracted, while providing a friendly (or strict!) digital presence.

![Max Preview](app/icon.svg)

## Features

- **AI Focus Tracking**: Uses **TensorFlow.js (BlazeFace)** to detect your face and Ensure you are looking at the screen.
- **Distraction Alerts**: Sounds a siren and displays visual warnings if you look away or leave your desk.
- **Sleep Mode**: Need a break? Toggle Sleep Mode to pause tracking while keeping your session timer running. Max closes his eyes and snoozes.
- **Interactive Digital Eyes**: Max's eyes follow your movement on screen and react to your status (Happy, Angry, Sleeping).
- **Session Management**:
  - Set custom durations and deadlines.
  - Track your history with detailed logs.
  - "Strict" mode is always on—Max is watching!
- **Modern UI**: Built with a sleek, dark-themed aesthetic using **Tailwind CSS**.

## Tech Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **AI/ML**: [TensorFlow.js](https://www.tensorflow.org/js) & BlazeFace Model
- **State Management**: React Hooks & Context

## Getting Started

1.  **Clone the repository**:

    ```bash
    git clone https://github.com/yourusername/max-study-timer.git
    cd max
    ```

2.  **Install dependencies**:

    ```bash
    npm install
    # or
    yarn install
    ```

3.  **Run the development server**:

    ```bash
    npm run dev
    ```

4.  **Open locally**:
    Visit [http://localhost:3000](http://localhost:3000) in your browser. Allow webcam access when prompted!

## Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request.

## License

This project is open source and available under the [MIT License](LICENSE).
