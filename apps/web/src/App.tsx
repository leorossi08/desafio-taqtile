import { ErrorBoundary } from '@components/common/error-boundary.component';
import QuestBoardPage from '@components/quests/quest-board.page';

const App = () => {
  return (
    <ErrorBoundary>
      <main>
        <QuestBoardPage />
      </main>
    </ErrorBoundary>
  );
};

export default App;
