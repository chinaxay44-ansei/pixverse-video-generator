import { VideoTask } from '@/types/pixverse';

const STORAGE_KEY = 'pixverse_video_history';

export class LocalStorage {
  /**
   * 保存任务到本地存储
   */
  static saveTask(task: VideoTask): void {
    try {
      const history = this.getHistory();
      const existingIndex = history.findIndex(t => t.id === task.id);
      
      if (existingIndex >= 0) {
        // 更新现有任务
        history[existingIndex] = task;
      } else {
        // 添加新任务
        history.unshift(task);
      }

      // 只保留最近100个任务
      const limitedHistory = history.slice(0, 100);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(limitedHistory));
    } catch (error) {
      console.error('保存任务失败:', error);
    }
  }

  /**
   * 获取历史任务
   */
  static getHistory(): VideoTask[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('读取历史记录失败:', error);
      return [];
    }
  }

  /**
   * 根据ID查询任务
   */
  static getTaskById(id: number): VideoTask | null {
    try {
      const history = this.getHistory();
      return history.find(task => task.id === id) || null;
    } catch (error) {
      console.error('查询任务失败:', error);
      return null;
    }
  }

  /**
   * 删除任务
   */
  static deleteTask(id: number): void {
    try {
      const history = this.getHistory();
      const filteredHistory = history.filter(task => task.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredHistory));
    } catch (error) {
      console.error('删除任务失败:', error);
    }
  }

  /**
   * 清空历史记录
   */
  static clearHistory(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('清空历史记录失败:', error);
    }
  }
}