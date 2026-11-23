import { Modal } from '@atomic/obj.modal';
import { useI18n } from '@core/i18n/i18n.context';
import type { Achievement } from '@domain/model/quest.model';

interface AchievementsModalProps {
  opened: boolean;
  onClose: () => void;
  achievements: Achievement[];
}

export const AchievementsModal = ({ opened, onClose, achievements }: AchievementsModalProps) => {
  const { t } = useI18n();
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <Modal opened={opened} onClose={onClose} title={t.achievements.title} description={t.achievements.description}>
      <p className="qb-achievements__summary">{t.achievements.summary(unlockedCount, achievements.length)}</p>
      <ul className="qb-achievements">
        {achievements.map(achievement => (
          <li
            key={achievement.code}
            className={`qb-achievement ${achievement.unlocked ? 'qb-achievement--unlocked' : 'qb-achievement--locked'}`}>
            <span className="qb-achievement__icon" aria-hidden="true">
              {achievement.unlocked ? '🏆' : '🔒'}
            </span>
            <div>
              <strong className="qb-achievement__title">
                {t.achievements.catalog[achievement.code]?.title ?? achievement.title}
              </strong>
              <p className="qb-achievement__description">
                {t.achievements.catalog[achievement.code]?.description ?? achievement.description}
              </p>
              <span className="qb-achievement__status">
                {achievement.unlocked ? t.achievements.unlocked : t.achievements.locked}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  );
};
