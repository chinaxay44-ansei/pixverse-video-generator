import VideoGenerator from '@/components/VideoGenerator';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            Pixverse 视频生成器
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            使用AI技术将您的文字描述转换为精美的视频内容，体验前沿的视频生成技术
          </p>
        </header>

        {/* Main Content */}
        <main className="max-w-4xl mx-auto">
          <VideoGenerator />
        </main>

        {/* Footer */}
        <footer className="text-center mt-16 py-8 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Powered by Pixverse API • 简约 • 高效 • 智能
          </p>
        </footer>
      </div>
    </div>
  );
}
