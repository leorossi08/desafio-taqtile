import { Modal } from '@atomic/obj.modal';
import type { Achievement } from '@domain/model/quest.model';

interface AchievementsModalProps {
  opened: boolean;
  onClose: () => void;
  achievements: Achievement[];
}

export const AchievementsModal = ({ opened, onClose, achievements }: AchievementsModalProps) => {
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <Modal opened={opened} onClose={onClose} title="Conquistas" description="Conquistas desbloqueadas e bloqueadas">
      <p className="qb-achievements__summary">
        {unlockedCount} de {achievements.length} conquistas desbloqueadas
      </p>
      <ul className="qb-achievements">
        {achievements.map(achievement => (
          <li
            key={achievement.code}
            className={`qb-achievement ${achievement.unlocked ? 'qb-achievement--unlocked' : 'qb-achievement--locked'}`}>
            <span className="qb-achievement__icon" aria-hidden="true">
              {achievement.unlocked ? '🏆' : '🔒'}
            </span>
            <div>
              <strong className="qb-achievement__title">{achievement.title}</strong>
              <p className="qb-achievement__description">{achievement.description}</p>
              <span className="qb-achievement__status">{achievement.unlocked ? 'Desbloqueada' : 'Bloqueada'}</span>
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  );
};
