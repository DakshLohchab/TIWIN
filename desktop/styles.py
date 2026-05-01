APP_STYLESHEET = """
QMainWindow {
  background: #f5f6f2;
}

QWidget {
  color: #172026;
  font-family: "Segoe UI";
  font-size: 13px;
}

QFrame#Sidebar {
  background: #11181d;
  border: none;
}

QLabel#Brand {
  color: #ffffff;
  font-size: 18px;
  font-weight: 700;
}

QLabel#MutedDark {
  color: #8fa0aa;
}

QPushButton#NavButton {
  background: transparent;
  border: none;
  border-radius: 8px;
  color: #c7d2d9;
  font-weight: 600;
  padding: 10px 12px;
  text-align: left;
}

QPushButton#NavButton:checked,
QPushButton#NavButton:hover {
  background: #22313a;
  color: #ffffff;
}

QFrame#Panel {
  background: #ffffff;
  border: 1px solid #dfe4da;
  border-radius: 8px;
}

QLabel#PageTitle {
  font-size: 24px;
  font-weight: 750;
}

QLabel#SectionTitle {
  font-size: 14px;
  font-weight: 750;
}

QTextEdit#PromptBox {
  background: #ffffff;
  border: 1px solid #cfd8cf;
  border-radius: 8px;
  font-size: 14px;
  padding: 10px;
}

QPushButton#PrimaryButton {
  background: #172026;
  border: 1px solid #172026;
  border-radius: 8px;
  color: #ffffff;
  font-weight: 750;
  min-height: 40px;
  padding: 0 16px;
}

QPushButton#PrimaryButton:disabled {
  background: #8b969b;
  border-color: #8b969b;
}

QPushButton#SecondaryButton {
  background: #ffffff;
  border: 1px solid #cfd8cf;
  border-radius: 8px;
  color: #172026;
  font-weight: 650;
  min-height: 36px;
  padding: 0 12px;
}

QCheckBox {
  spacing: 8px;
}

QComboBox, QLineEdit {
  background: #ffffff;
  border: 1px solid #cfd8cf;
  border-radius: 8px;
  min-height: 34px;
  padding: 0 8px;
}

QListWidget {
  background: #ffffff;
  border: none;
}

QListWidget::item {
  border-bottom: 1px solid #edf0ea;
  padding: 10px;
}

QTextEdit#LogView {
  background: #10171c;
  border: none;
  border-radius: 8px;
  color: #d8e1e6;
  font-family: "Cascadia Mono", Consolas;
  font-size: 12px;
  padding: 10px;
}
"""

