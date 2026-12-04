import { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Modal } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

type Task = { id: string; title: string; subject: string; done: boolean };

const DEFAULT_SUBJECTS = ["Математика", "Программирование", "Английский", "Другое"];
const TASKS_KEY = "studyplan_tasks";
const SUBJECTS_KEY = "studyplan_subjects";

export default function Index() {
  const [text, setText] = useState("");
  const [subjects, setSubjects] = useState<string[]>(DEFAULT_SUBJECTS);
  const [subject, setSubject] = useState(DEFAULT_SUBJECTS[0]);
  const [filter, setFilter] = useState<"all" | "active" | "done">("all");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Состояния для добавления нового предмета
  const [modalVisible, setModalVisible] = useState(false);
  const [newSubject, setNewSubject] = useState("");

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(TASKS_KEY), AsyncStorage.getItem(SUBJECTS_KEY)]).then(
      ([savedTasks, savedSubjects]) => {
        if (savedTasks) setTasks(JSON.parse(savedTasks));
        if (savedSubjects) {
          const parsed: string[] = JSON.parse(savedSubjects);
          if (parsed.length > 0) {
            setSubjects(parsed);
            setSubject(parsed[0]);
          }
        }
        setLoaded(true);
      }
    );
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  }, [tasks, loaded]);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(SUBJECTS_KEY, JSON.stringify(subjects));
  }, [subjects, loaded]);

  const addTask = () => {
    if (!text.trim()) return;
    setTasks([...tasks, { id: Date.now().toString(), title: text.trim(), subject, done: false }]);
    setText("");
  };

  const handleAddSubject = () => {
    const trimmed = newSubject.trim();
    if (!trimmed) return;

    // Если такого предмета ещё нет — добавляем в список
    const existing = subjects.find(s => s.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      setSubject(existing);
    } else {
      setSubjects([...subjects, trimmed]);
      setSubject(trimmed);
    }

    setNewSubject("");
    setModalVisible(false);
  };

  const toggle = (id: string) =>
    setTasks(tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t)));

  const remove = (id: string) => setTasks(tasks.filter(t => t.id !== id));

  const visible = tasks.filter(t =>
    filter === "all" ? true : filter === "done" ? t.done : !t.done
  );
  const doneCount = tasks.filter(t => t.done).length;

  return (
    <View style={s.container}>
      <Text style={s.title}>StudyPlan</Text>
      <Text style={s.stat}>Выполнено: {doneCount} из {tasks.length}</Text>

      <View style={s.row}>
        <TextInput
          style={s.input}
          placeholder="Новая задача"
          placeholderTextColor="#999"
          value={text}
          onChangeText={setText}
          onSubmitEditing={addTask}
        />
        <TouchableOpacity style={s.addBtn} onPress={addTask}>
          <Text style={s.addText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Выбор предмета + кнопка добавления нового урока/пары */}
      <View style={s.chips}>
        {subjects.map(sub => (
          <TouchableOpacity
            key={sub}
            style={[s.chip, subject === sub && s.chipActive]}
            onPress={() => setSubject(sub)}
          >
            <Text style={[s.chipText, subject === sub && { color: "#000" }]}>{sub}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={s.addSubChip} onPress={() => setModalVisible(true)}>
          <Text style={s.addSubText}>+ Урок/пару</Text>
        </TouchableOpacity>
      </View>

      {/* Фильтры задач */}
      <View style={s.chips}>
        {(["all", "active", "done"] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[s.chip, filter === f && s.chipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[s.chipText, filter === f && { color: "#000" }]}>
              {f === "all" ? "Все" : f === "active" ? "Активные" : "Готовые"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={visible}
        keyExtractor={t => t.id}
        ListEmptyComponent={<Text style={s.empty}>Задач пока нет</Text>}
        renderItem={({ item }) => (
          <View style={s.task}>
            <TouchableOpacity onPress={() => toggle(item.id)} style={{ flex: 1 }}>
              <Text style={[s.taskText, item.done && s.done]}>{item.title}</Text>
              <Text style={s.sub}>{item.subject}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => remove(item.id)}>
              <Text style={{ color: "#e55" }}>Удалить</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      {/* Модальное окно для ввода нового урока/пары */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={s.modalBg}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Новый урок / пара</Text>
            <TextInput
              style={s.modalInput}
              placeholder="Например: Физика или Базы данных"
              placeholderTextColor="#999"
              value={newSubject}
              onChangeText={setNewSubject}
              onSubmitEditing={handleAddSubject}
              autoFocus
            />
            <View style={s.modalBtns}>
              <TouchableOpacity
                style={[s.modalBtn, { backgroundColor: "#555" }]}
                onPress={() => {
                  setNewSubject("");
                  setModalVisible(false);
                }}
              >
                <Text style={{ color: "#fff" }}>Отмена</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.modalBtn, { backgroundColor: "#ffd33d" }]}
                onPress={handleAddSubject}
              >
                <Text style={{ color: "#000", fontWeight: "bold" }}>Добавить</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#25292e", padding: 20, paddingTop: 60 },
  title: { color: "#fff", fontSize: 28, fontWeight: "bold" },
  stat: { color: "#aaa", marginBottom: 16, marginTop: 4 },
  row: { flexDirection: "row", marginBottom: 12 },
  input: { flex: 1, backgroundColor: "#3a3f47", color: "#fff", padding: 12, borderRadius: 8 },
  addBtn: { backgroundColor: "#ffd33d", marginLeft: 10, paddingHorizontal: 20, justifyContent: "center", borderRadius: 8 },
  addText: { fontSize: 24, fontWeight: "bold" },
  chips: { flexDirection: "row", flexWrap: "wrap", marginBottom: 10 },
  chip: { backgroundColor: "#3a3f47", paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, marginRight: 8, marginBottom: 6 },
  chipActive: { backgroundColor: "#ffd33d" },
  chipText: { color: "#fff" },
  addSubChip: { borderWidth: 1, borderColor: "#ffd33d", borderStyle: "dashed", paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, marginRight: 8, marginBottom: 6 },
  addSubText: { color: "#ffd33d", fontWeight: "600" },
  task: { flexDirection: "row", alignItems: "center", backgroundColor: "#3a3f47", padding: 14, borderRadius: 8, marginBottom: 10 },
  taskText: { color: "#fff", fontSize: 16 },
  sub: { color: "#ffd33d", fontSize: 12, marginTop: 2 },
  done: { textDecorationLine: "line-through", color: "#888" },
  empty: { color: "#888", textAlign: "center", marginTop: 30 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center", padding: 20 },
  modalCard: { width: "100%", maxWidth: 400, backgroundColor: "#2f343b", borderRadius: 12, padding: 20 },
  modalTitle: { color: "#fff", fontSize: 18, fontWeight: "bold", marginBottom: 12 },
  modalInput: { backgroundColor: "#3a3f47", color: "#fff", padding: 12, borderRadius: 8, marginBottom: 16 },
  modalBtns: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
  modalBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
});
