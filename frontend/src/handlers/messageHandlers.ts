// yeh messageHandlers.ts hai — server se aane wale saare WebSocket events yahan handle honge
// yeh centralized handling ke liye hai — ek jagah sab manage karo
import { AppDispatch } from "../store/store"; // Redux dispatch ka type import kiya
import { setCode } from "../store/slices/editorSlice"; // editor ke actions import kiye
import { addParticipant, removeParticipant, setParticipants } from "../store/slices/roomSlice"; // room ke actions
import { addMessage } from "../store/slices/chatSlice"; // chat ke actions
import { executionSuccess, executionFailure } from "../store/slices/executionSlice"; // execution ke actions

// Participant ka type — server se jo participant data aata hai uska shape
interface ParticipantData {
  id: string; // participant ka id
  name: string; // participant ka naam
  isHost: boolean; // host hai ya nahi
  color: string; // cursor color
}

// ChatMessageData ka type — server se jo message data aata hai uska shape
interface ChatMessageData {
  id: string; // message ka id
  userId: string; // sender ka id
  userName: string; // sender ka naam
  text: string; // message text
  timestamp: number; // kab aaya
  type: "user" | "system"; // user ka hai ya system ka
}

// ExecutionResultData ka type — code execution ka result
interface ExecutionResultData {
  output: string; // code ka output
  error?: string; // error aayi ho to
  executionTime: number; // kitne time mein chala
}

// setupMessageHandlers — yeh function call karke saare listeners ek saath register karte hain
// dispatch parameter isliye hai kyunki Redux actions dispatch karne hain
export const setupMessageHandlers = (
  dispatch: AppDispatch, // Redux dispatch function
  websocketService: { on: (event: string, callback: (...args: unknown[]) => void) => void } // websocket service
): void => {

  // "code-update" event — jab doosra user code change kare to yeh aayega
  websocketService.on("code-update", (...args: unknown[]) => {
    const data = args[0] as { code: string }; // server se aaya data cast kiya
    dispatch(setCode(data.code)); // naya code Redux store mein save kar do
    // isse poori team ko same code dikhega
  });

  // "user-joined" event — jab koi naya participant room mein aaye
  websocketService.on("user-joined", (...args: unknown[]) => {
    const participant = args[0] as ParticipantData; // participant data cast kiya
    dispatch(addParticipant(participant)); // participant list mein add kar do
    // system message bhi daalo — "XYZ room mein aaya"
    dispatch(addMessage({
      id: Date.now().toString(), // current timestamp ko string mein id ke roop mein use kiya
      userId: "system", // system ka message hai
      userName: "System", // system naam
      text: `${participant.name} joined the room`, // message text
      timestamp: Date.now(), // abhi ka time
      type: "system", // system type ka message
    }));
  });

  // "user-left" event — jab koi participant room chhode
  websocketService.on("user-left", (...args: unknown[]) => {
    const data = args[0] as { id: string; name: string }; // data cast kiya
    dispatch(removeParticipant(data.id)); // participant list se hatao
    dispatch(addMessage({
      id: Date.now().toString(), // unique id
      userId: "system", // system message
      userName: "System", // system naam
      text: `${data.name} left the room`, // message text
      timestamp: Date.now(), // abhi ka time
      type: "system", // system type
    }));
  });

  // "room-participants" event — room join karne pe saare existing participants ki list milti hai
  websocketService.on("room-participants", (...args: unknown[]) => {
    const participants = args[0] as ParticipantData[]; // participants array cast kiya
    dispatch(setParticipants(participants)); // poori list ek saath set kar di
  });

  // "chat-message" event — kisi ne message bheja
  websocketService.on("chat-message", (...args: unknown[]) => {
    const message = args[0] as ChatMessageData; // message data cast kiya
    dispatch(addMessage(message)); // message Redux store mein add kar do
  });

  // "execution-result" event — server ne code run karke result bheja
  websocketService.on("execution-result", (...args: unknown[]) => {
    const result = args[0] as ExecutionResultData; // result cast kiya
    if (result.error) { // agar error hai
      dispatch(executionFailure(result.error)); // failure action dispatch karo
    } else { // koi error nahi
      dispatch(executionSuccess({ // success action dispatch karo
        output: result.output, // output save karo
        executionTime: result.executionTime, // time save karo
      }));
    }
  });
};
