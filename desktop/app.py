from __future__ import annotations

import json
import sys
from pathlib import Path

from PySide6.QtCore import Qt, QThreadPool
from PySide6.QtGui import QAction, QDesktopServices
from PySide6.QtWidgets import (
    QApplication,
    QCheckBox,
    QComboBox,
    QFrame,
    QGridLayout,
    QHBoxLayout,
    QLabel,
    QListWidget,
    QListWidgetItem,
    QMainWindow,
    QMessageBox,
    QPushButton,
    QSplitter,
    QStackedWidget,
    QTextEdit,
    QVBoxLayout,
    QWidget,
)
from PySide6.QtCore import QUrl

from core.config import Settings
from desktop.styles import APP_STYLESHEET
from desktop.view_models import DesktopBuildOptions
from desktop.workers import ProductBuildWorker


class AgentDesktopWindow(QMainWindow):
    def __init__(self, settings: Settings) -> None:
        super().__init__()
        self.settings = settings
        self.thread_pool = QThreadPool.globalInstance()
        self.last_artifact: Path | None = None
        self.setWindowTitle("Local Win11 Agent")
        self.resize(1280, 820)
        self.setMinimumSize(1040, 680)
        self.setStyleSheet(APP_STYLESHEET)
        self._build_menu()
        self._build_layout()
        self._refresh_audit()
        self._refresh_projects()

    def _build_menu(self) -> None:
        file_menu = self.menuBar().addMenu("File")
        open_workspace = QAction("Open Workspace", self)
        open_workspace.triggered.connect(lambda: self._open_path(self.settings.workspace))
        file_menu.addAction(open_workspace)
        refresh = QAction("Refresh", self)
        refresh.triggered.connect(self._refresh_all)
        file_menu.addAction(refresh)

    def _build_layout(self) -> None:
        shell = QWidget()
        layout = QHBoxLayout(shell)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.setSpacing(0)
        layout.addWidget(self._sidebar(), 0)
        layout.addWidget(self._main_area(), 1)
        self.setCentralWidget(shell)

    def _sidebar(self) -> QFrame:
        frame = QFrame()
        frame.setObjectName("Sidebar")
        frame.setFixedWidth(230)
        layout = QVBoxLayout(frame)
        layout.setContentsMargins(18, 20, 18, 20)
        brand = QLabel("Win11 Agent")
        brand.setObjectName("Brand")
        layout.addWidget(brand)
        subtitle = QLabel("Local product operator")
        subtitle.setObjectName("MutedDark")
        layout.addWidget(subtitle)
        layout.addSpacing(20)
        self.nav_build = self._nav_button("Build")
        self.nav_projects = self._nav_button("Projects")
        self.nav_audit = self._nav_button("Audit")
        self.nav_settings = self._nav_button("Settings")
        self.nav_build.setChecked(True)
        for index, button in enumerate(
            [self.nav_build, self.nav_projects, self.nav_audit, self.nav_settings]
        ):
            button.clicked.connect(lambda checked=False, i=index: self._set_page(i))
            layout.addWidget(button)
        layout.addStretch(1)
        status = QLabel("Dry-run ON" if self.settings.dry_run else "Live execution")
        status.setObjectName("MutedDark")
        layout.addWidget(status)
        return frame

    def _nav_button(self, text: str) -> QPushButton:
        button = QPushButton(text)
        button.setCheckable(True)
        button.setObjectName("NavButton")
        return button

    def _main_area(self) -> QWidget:
        self.pages = QStackedWidget()
        self.pages.addWidget(self._build_page())
        self.pages.addWidget(self._projects_page())
        self.pages.addWidget(self._audit_page())
        self.pages.addWidget(self._settings_page())
        return self.pages

    def _build_page(self) -> QWidget:
        page = QWidget()
        outer = QVBoxLayout(page)
        outer.setContentsMargins(26, 24, 26, 24)
        title = QLabel("Build a Product")
        title.setObjectName("PageTitle")
        outer.addWidget(title)
        splitter = QSplitter(Qt.Orientation.Horizontal)
        splitter.addWidget(self._composer_panel())
        splitter.addWidget(self._run_panel())
        splitter.setSizes([760, 420])
        outer.addWidget(splitter, 1)
        return page

    def _composer_panel(self) -> QFrame:
        panel = self._panel()
        layout = QVBoxLayout(panel)
        layout.setContentsMargins(18, 18, 18, 18)
        label = QLabel("Prompt")
        label.setObjectName("SectionTitle")
        layout.addWidget(label)
        self.prompt_box = QTextEdit()
        self.prompt_box.setObjectName("PromptBox")
        self.prompt_box.setPlaceholderText("Describe the app or website your customer wants...")
        self.prompt_box.setMinimumHeight(170)
        layout.addWidget(self.prompt_box)
        options = QGridLayout()
        self.research_check = QCheckBox("Research")
        self.research_check.setChecked(True)
        self.install_check = QCheckBox("Run install/build")
        self.browser_check = QCheckBox("Browser verify")
        self.agentic_check = QCheckBox("Agentic implementation")
        self.deploy_combo = QComboBox()
        self.deploy_combo.addItems(["vercel", "netlify", "docker", "custom"])
        options.addWidget(self.research_check, 0, 0)
        options.addWidget(self.install_check, 0, 1)
        options.addWidget(self.browser_check, 1, 0)
        options.addWidget(self.agentic_check, 1, 1)
        options.addWidget(QLabel("Deployment"), 2, 0)
        options.addWidget(self.deploy_combo, 2, 1)
        layout.addLayout(options)
        self.build_button = QPushButton("Build product")
        self.build_button.setObjectName("PrimaryButton")
        self.build_button.clicked.connect(self._start_build)
        layout.addWidget(self.build_button)
        layout.addStretch(1)
        return panel

    def _run_panel(self) -> QFrame:
        panel = self._panel()
        layout = QVBoxLayout(panel)
        layout.setContentsMargins(18, 18, 18, 18)
        title = QLabel("Run Timeline")
        title.setObjectName("SectionTitle")
        layout.addWidget(title)
        self.timeline = QListWidget()
        layout.addWidget(self.timeline, 1)
        self.result_label = QLabel("No run yet")
        layout.addWidget(self.result_label)
        actions = QHBoxLayout()
        self.open_artifact_button = QPushButton("Open artifact")
        self.open_artifact_button.setObjectName("SecondaryButton")
        self.open_artifact_button.setEnabled(False)
        self.open_artifact_button.clicked.connect(self._open_last_artifact)
        actions.addWidget(self.open_artifact_button)
        refresh = QPushButton("Refresh audit")
        refresh.setObjectName("SecondaryButton")
        refresh.clicked.connect(self._refresh_audit)
        actions.addWidget(refresh)
        layout.addLayout(actions)
        return panel

    def _projects_page(self) -> QWidget:
        page = QWidget()
        layout = QVBoxLayout(page)
        layout.setContentsMargins(26, 24, 26, 24)
        title = QLabel("Generated Projects")
        title.setObjectName("PageTitle")
        layout.addWidget(title)
        self.project_list = QListWidget()
        layout.addWidget(self.project_list, 1)
        open_button = QPushButton("Open selected")
        open_button.setObjectName("PrimaryButton")
        open_button.clicked.connect(self._open_selected_project)
        layout.addWidget(open_button)
        return page

    def _audit_page(self) -> QWidget:
        page = QWidget()
        layout = QVBoxLayout(page)
        layout.setContentsMargins(26, 24, 26, 24)
        title = QLabel("Audit Log")
        title.setObjectName("PageTitle")
        layout.addWidget(title)
        self.audit_view = QTextEdit()
        self.audit_view.setObjectName("LogView")
        self.audit_view.setReadOnly(True)
        layout.addWidget(self.audit_view, 1)
        refresh = QPushButton("Refresh")
        refresh.setObjectName("SecondaryButton")
        refresh.clicked.connect(self._refresh_audit)
        layout.addWidget(refresh)
        return page

    def _settings_page(self) -> QWidget:
        page = QWidget()
        layout = QVBoxLayout(page)
        layout.setContentsMargins(26, 24, 26, 24)
        title = QLabel("Safety & Runtime")
        title.setObjectName("PageTitle")
        layout.addWidget(title)
        panel = self._panel()
        grid = QGridLayout(panel)
        grid.setContentsMargins(18, 18, 18, 18)
        values = [
            ("Workspace", str(self.settings.workspace)),
            ("Dry-run", str(self.settings.dry_run)),
            ("Destructive shell", str(self.settings.allow_destructive_shell)),
            ("Workspace escape", str(self.settings.allow_workspace_escape)),
            ("High-risk approval", str(self.settings.require_approval_for_high_risk)),
            ("Audit log", str(self.settings.audit_log_path)),
            ("LLM provider", self.settings.llm_provider),
        ]
        for row, (key, value) in enumerate(values):
            name = QLabel(key)
            name.setObjectName("SectionTitle")
            grid.addWidget(name, row, 0)
            grid.addWidget(QLabel(value), row, 1)
        layout.addWidget(panel)
        layout.addStretch(1)
        return page

    def _panel(self) -> QFrame:
        panel = QFrame()
        panel.setObjectName("Panel")
        return panel

    def _set_page(self, index: int) -> None:
        for button in [self.nav_build, self.nav_projects, self.nav_audit, self.nav_settings]:
            button.setChecked(False)
        [self.nav_build, self.nav_projects, self.nav_audit, self.nav_settings][index].setChecked(True)
        self.pages.setCurrentIndex(index)
        if index == 1:
            self._refresh_projects()
        if index == 2:
            self._refresh_audit()

    def _start_build(self) -> None:
        prompt = self.prompt_box.toPlainText().strip()
        if not prompt:
            QMessageBox.warning(self, "Prompt required", "Describe the product before starting.")
            return
        options = DesktopBuildOptions(
            prompt=prompt,
            research=self.research_check.isChecked(),
            run_install=self.install_check.isChecked(),
            run_browser=self.browser_check.isChecked(),
            agentic=self.agentic_check.isChecked(),
            deploy_target=self.deploy_combo.currentText(),
        )
        self.timeline.clear()
        self._add_timeline("Queued build")
        self.build_button.setEnabled(False)
        worker = ProductBuildWorker(self.settings, options)
        worker.signals.started.connect(self._add_timeline)
        worker.signals.progress.connect(self._add_timeline)
        worker.signals.finished.connect(self._build_finished)
        worker.signals.failed.connect(self._build_failed)
        self.thread_pool.start(worker)

    def _build_finished(self, payload: dict) -> None:
        self.build_button.setEnabled(True)
        artifact = payload.get("artifact")
        if artifact:
            self.last_artifact = Path(artifact)
            self.open_artifact_button.setEnabled(True)
        self.result_label.setText(
            f"{payload.get('product_name', 'Product')} | {payload.get('stage', 'unknown')}"
        )
        self._add_timeline(f"Artifact: {artifact}")
        self._refresh_audit()
        self._refresh_projects()

    def _build_failed(self, error: str) -> None:
        self.build_button.setEnabled(True)
        self.result_label.setText(error)
        self._add_timeline(error)

    def _add_timeline(self, text: str) -> None:
        self.timeline.addItem(QListWidgetItem(text))
        self.timeline.scrollToBottom()

    def _refresh_audit(self) -> None:
        path = self.settings.workspace / self.settings.audit_log_path if self.settings.audit_log_path else None
        if not path or not path.exists():
            self.audit_view.setPlainText("No audit events yet.")
            return
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()[-200:]
        rendered = []
        for line in lines:
            try:
                event = json.loads(line)
                rendered.append(
                    f"{event.get('timestamp')}  {event.get('event_type')}  {event.get('payload')}"
                )
            except json.JSONDecodeError:
                rendered.append(line)
        self.audit_view.setPlainText("\n".join(rendered))

    def _refresh_projects(self) -> None:
        self.project_list.clear()
        for package in sorted(self.settings.workspace.glob("*/package.json")):
            item = QListWidgetItem(f"{package.parent.name}\n{package.parent}")
            item.setData(Qt.ItemDataRole.UserRole, str(package.parent))
            self.project_list.addItem(item)

    def _open_selected_project(self) -> None:
        item = self.project_list.currentItem()
        if item:
            self._open_path(Path(item.data(Qt.ItemDataRole.UserRole)))

    def _open_last_artifact(self) -> None:
        if self.last_artifact:
            self._open_path(self.last_artifact)

    def _open_path(self, path: Path) -> None:
        QDesktopServices.openUrl(QUrl.fromLocalFile(str(path)))

    def _refresh_all(self) -> None:
        self._refresh_audit()
        self._refresh_projects()


def run_desktop(settings: Settings) -> int:
    app = QApplication.instance() or QApplication(sys.argv)
    window = AgentDesktopWindow(settings)
    window.show()
    return app.exec()
