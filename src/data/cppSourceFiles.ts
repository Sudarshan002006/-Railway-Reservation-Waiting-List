export interface CppFileModule {
  id: string;
  filename: string;
  role: string;
  lines: number;
  code: string;
}

const PASSENGER_H = `#ifndef PASSENGER_H
#define PASSENGER_H

#include <string>

// Core passenger data stored inside ConfirmedNode and WaitingNode.
struct Passenger {
    std::string pnr;
    std::string name;
    int age;
    char gender;         // 'M', 'F', or 'O'
    int trainNumber;
    std::string bookingTime;
};

#endif // PASSENGER_H
`;

const CONFIRMED_LIST_H = `#ifndef CONFIRMED_LIST_H
#define CONFIRMED_LIST_H

#include "Passenger.h"
#include <string>

// Node for Singly Linked List of CONFIRMED passengers.
struct ConfirmedNode {
    Passenger data;
    int seatNumber;
    ConfirmedNode* next;

    ConfirmedNode(const Passenger& p, int seat)
        : data(p), seatNumber(seat), next(nullptr) {}
};

// Custom Singly Linked List implemented from scratch (no std::list / std::vector).
class ConfirmedList {
private:
    ConfirmedNode* head;
    int count;

public:
    ConfirmedList();
    ~ConfirmedList();

    // Prevent shallow copies that could cause double-free errors
    ConfirmedList(const ConfirmedList&) = delete;
    ConfirmedList& operator=(const ConfirmedList&) = delete;

    void insert(const Passenger& p, int seatNumber);
    bool removeByPNR(const std::string& pnr, Passenger& removedOut, int& freedSeatOut);
    ConfirmedNode* findByPNR(const std::string& pnr) const;
    void display(int trainNumber, const std::string& trainName, int totalSeats) const;

    bool isEmpty() const;
    int size() const;
    void clear();
};

#endif // CONFIRMED_LIST_H
`;

const CONFIRMED_LIST_CPP = `#include "ConfirmedList.h"
#include <iomanip>
#include <iostream>

ConfirmedList::ConfirmedList() : head(nullptr), count(0) {}

// Destructor walks the singly linked list and frees every allocated node.
ConfirmedList::~ConfirmedList() {
    clear();
}

// Appends a new confirmed passenger node at the tail of the Singly Linked List: O(N).
void ConfirmedList::insert(const Passenger& p, int seatNumber) {
    ConfirmedNode* newNode = new ConfirmedNode(p, seatNumber);

    if (head == nullptr) {
        head = newNode;
    } else {
        ConfirmedNode* curr = head;
        while (curr->next != nullptr) {
            curr = curr->next;
        }
        curr->next = newNode;
    }
    ++count;
}

// Searches for a matching PNR, unlinks the node, frees memory, and returns the freed seat: O(N).
bool ConfirmedList::removeByPNR(const std::string& pnr, Passenger& removedOut, int& freedSeatOut) {
    if (head == nullptr) {
        return false;
    }

    // Case 1: Target node is at head
    if (head->data.pnr == pnr) {
        ConfirmedNode* temp = head;
        removedOut = temp->data;
        freedSeatOut = temp->seatNumber;
        head = head->next;
        delete temp;
        --count;
        return true;
    }

    // Case 2: Target node is in the middle or at tail
    ConfirmedNode* prev = head;
    ConfirmedNode* curr = head->next;
    while (curr != nullptr) {
        if (curr->data.pnr == pnr) {
            prev->next = curr->next;
            removedOut = curr->data;
            freedSeatOut = curr->seatNumber;
            delete curr;
            --count;
            return true;
        }
        prev = curr;
        curr = curr->next;
    }
    return false;
}

// Linear traversal to locate a confirmed passenger by PNR: O(N).
ConfirmedNode* ConfirmedList::findByPNR(const std::string& pnr) const {
    ConfirmedNode* curr = head;
    while (curr != nullptr) {
        if (curr->data.pnr == pnr) {
            return curr;
        }
        curr = curr->next;
    }
    return nullptr;
}

void ConfirmedList::display(int trainNumber, const std::string& trainName, int totalSeats) const {
    std::cout << "\\n=== CONFIRMED PASSENGERS — " << trainNumber << " " << trainName << " ===\\n";
    if (head == nullptr) {
        std::cout << "  (No confirmed passengers on this train.)\\n";
        return;
    }

    const std::string sep = "+---------+--------------------+-----+-----+------+----------+";
    std::cout << sep << "\\n";
    std::cout << "| " << std::left << std::setw(7) << "PNR"
              << " | " << std::setw(18) << "Name"
              << " | " << std::setw(3) << "Age"
              << " | " << std::setw(3) << "Gen"
              << " | " << std::setw(4) << "Seat"
              << " | " << std::setw(8) << "Booked" << " |\\n";
    std::cout << sep << "\\n";

    ConfirmedNode* curr = head;
    while (curr != nullptr) {
        std::string shortName = curr->data.name.substr(0, 18);
        std::string seatLabel = "#" + std::to_string(curr->seatNumber);
        std::cout << "| " << std::left << std::setw(7) << curr->data.pnr
                  << " | " << std::setw(18) << shortName
                  << " | " << std::right << std::setw(3) << curr->data.age
                  << " | " << std::left << std::setw(3) << curr->data.gender
                  << " | " << std::setw(4) << seatLabel
                  << " | " << std::setw(8) << curr->data.bookingTime << " |\\n";
        curr = curr->next;
    }
    std::cout << sep << "\\n";
    std::cout << "Total Confirmed: " << count << " / " << totalSeats << "\\n";
}

bool ConfirmedList::isEmpty() const { return head == nullptr; }
int ConfirmedList::size() const { return count; }

void ConfirmedList::clear() {
    ConfirmedNode* curr = head;
    while (curr != nullptr) {
        ConfirmedNode* nextNode = curr->next;
        delete curr;
        curr = nextNode;
    }
    head = nullptr;
    count = 0;
}
`;

const WAITING_QUEUE_H = `#ifndef WAITING_QUEUE_H
#define WAITING_QUEUE_H

#include "Passenger.h"
#include <string>

// Node for Linked-List FIFO Queue of WAITING LIST passengers.
struct WaitingNode {
    Passenger data;
    int waitingNumber;   // WL1, WL2, ...
    WaitingNode* next;

    WaitingNode(const Passenger& p, int wlNum)
        : data(p), waitingNumber(wlNum), next(nullptr) {}
};

// Custom Linked-List FIFO Queue implemented from scratch (no std::queue).
class WaitingQueue {
private:
    WaitingNode* front;
    WaitingNode* rear;
    int count;

    // Reassigns WL1, WL2, ... sequentially after dequeue or middle cancellation.
    void renumber();

public:
    WaitingQueue();
    ~WaitingQueue();

    WaitingQueue(const WaitingQueue&) = delete;
    WaitingQueue& operator=(const WaitingQueue&) = delete;

    // Standard FIFO Queue operations
    int enqueue(const Passenger& p);
    bool dequeue(Passenger& promotedOut);
    const WaitingNode* peek() const;
    bool isEmpty() const;
    int size() const;

    // Extended operations for railway waiting list management
    bool removeByPNR(const std::string& pnr, Passenger& removedOut, int& oldWlOut);
    WaitingNode* findByPNR(const std::string& pnr) const;
    void display(int trainNumber, const std::string& trainName, int maxWaiting) const;
    void clear();
};

#endif // WAITING_QUEUE_H
`;

const WAITING_QUEUE_CPP = `#include "WaitingQueue.h"
#include <iomanip>
#include <iostream>

WaitingQueue::WaitingQueue() : front(nullptr), rear(nullptr), count(0) {}

// Destructor frees every node remaining in the FIFO queue.
WaitingQueue::~WaitingQueue() {
    clear();
}

void WaitingQueue::renumber() {
    WaitingNode* curr = front;
    int wl = 1;
    while (curr != nullptr) {
        curr->waitingNumber = wl++;
        curr = curr->next;
    }
}

// Enqueues a passenger at the rear of the queue in O(1) time.
int WaitingQueue::enqueue(const Passenger& p) {
    int wlNum = count + 1;
    WaitingNode* newNode = new WaitingNode(p, wlNum);

    if (rear == nullptr) {
        front = rear = newNode;
    } else {
        rear->next = newNode;
        rear = newNode;
    }
    ++count;
    return wlNum;
}

// Dequeues the front passenger (FIFO fairness) and renumbers remaining nodes.
bool WaitingQueue::dequeue(Passenger& promotedOut) {
    if (front == nullptr) {
        return false;
    }

    WaitingNode* temp = front;
    promotedOut = temp->data;
    front = front->next;
    if (front == nullptr) {
        rear = nullptr; // Queue became empty
    }
    delete temp;
    --count;
    renumber();
    return true;
}

const WaitingNode* WaitingQueue::peek() const { return front; }
bool WaitingQueue::isEmpty() const { return front == nullptr; }
int WaitingQueue::size() const { return count; }

// Removes a waiting passenger from front, middle, or rear of the queue: O(W).
bool WaitingQueue::removeByPNR(const std::string& pnr, Passenger& removedOut, int& oldWlOut) {
    if (front == nullptr) {
        return false;
    }

    if (front->data.pnr == pnr) {
        oldWlOut = front->waitingNumber;
        return dequeue(removedOut);
    }

    WaitingNode* prev = front;
    WaitingNode* curr = front->next;
    while (curr != nullptr) {
        if (curr->data.pnr == pnr) {
            prev->next = curr->next;
            if (curr == rear) {
                rear = prev; // Maintain valid rear pointer when last node is deleted
            }
            removedOut = curr->data;
            oldWlOut = curr->waitingNumber;
            delete curr;
            --count;
            renumber();
            return true;
        }
        prev = curr;
        curr = curr->next;
    }
    return false;
}

WaitingNode* WaitingQueue::findByPNR(const std::string& pnr) const {
    WaitingNode* curr = front;
    while (curr != nullptr) {
        if (curr->data.pnr == pnr) {
            return curr;
        }
        curr = curr->next;
    }
    return nullptr;
}

void WaitingQueue::display(int trainNumber, const std::string& trainName, int maxWaiting) const {
    std::cout << "\\n=== WAITING LIST (FIFO QUEUE) — " << trainNumber << " " << trainName << " ===\\n";
    if (front == nullptr) {
        std::cout << "  (Waiting list is currently empty.)\\n";
        return;
    }

    const std::string sep = "+------+---------+--------------------+-----+-----+----------+";
    std::cout << sep << "\\n";
    std::cout << "| " << std::left << std::setw(4) << "WL#"
              << " | " << std::setw(7) << "PNR"
              << " | " << std::setw(18) << "Name"
              << " | " << std::setw(3) << "Age"
              << " | " << std::setw(3) << "Gen"
              << " | " << std::setw(8) << "Queued" << " |\\n";
    std::cout << sep << "\\n";

    WaitingNode* curr = front;
    while (curr != nullptr) {
        std::string wlLabel = "WL" + std::to_string(curr->waitingNumber);
        std::string shortName = curr->data.name.substr(0, 18);
        std::cout << "| " << std::left << std::setw(4) << wlLabel
                  << " | " << std::setw(7) << curr->data.pnr
                  << " | " << std::setw(18) << shortName
                  << " | " << std::right << std::setw(3) << curr->data.age
                  << " | " << std::left << std::setw(3) << curr->data.gender
                  << " | " << std::setw(8) << curr->data.bookingTime << " |\\n";
        curr = curr->next;
    }
    std::cout << sep << "\\n";
    std::cout << "Total Waiting: " << count << " / " << maxWaiting << "\\n";
}

void WaitingQueue::clear() {
    WaitingNode* curr = front;
    while (curr != nullptr) {
        WaitingNode* nextNode = curr->next;
        delete curr;
        curr = nextNode;
    }
    front = nullptr;
    rear = nullptr;
    count = 0;
}
`;

const RESERVATION_SYSTEM_H = `#ifndef RESERVATION_SYSTEM_H
#define RESERVATION_SYSTEM_H

#include "ConfirmedList.h"
#include "WaitingQueue.h"
#include <string>

// Represents a single train with its own boolean seat array,
// Confirmed Singly Linked List, and Waiting List FIFO Queue.
struct Train {
    static const int MAX_STOPS = 5;
    int trainNumber;
    std::string trainName;
    std::string route;
    std::string stopNames[MAX_STOPS];
    std::string stopCodes[MAX_STOPS];
    int stopCount;
    int totalSeats;
    int maxWaiting;
    bool* seats; // 1-indexed dynamic boolean array: seats[1..totalSeats]
    ConfirmedList confirmedList;
    WaitingQueue waitingQueue;

    Train();
    ~Train();

    void init(int num, const std::string& name, const std::string& rt,
              const std::string names[], const std::string codes[], int count,
              int seatsCap, int wlCap);
    int findStopIndex(const std::string& query, int startIdx = 0) const;
    int findLowestFreeSeat() const;
    int countAvailableSeats() const;
};

class ReservationSystem {
private:
    static const int TRAIN_COUNT = 3;
    Train trains[TRAIN_COUNT];
    int nextPnrNumber;

    std::string generatePNR();
    std::string getCurrentTimeString() const;
    Train* findTrain(int trainNumber);
    const Train* findTrain(int trainNumber) const;
    bool isSystemEmpty() const;

public:
    ReservationSystem(int seatsPerTrain = 5, int maxWaitingPerTrain = 5);

    void listTrains() const;
    bool isValidTrain(int trainNumber) const;

    void bookTicket(int trainNumber, const std::string& name, int age, char gender);
    void cancelTicket(const std::string& pnr);
    void checkPnrStatus(const std::string& pnr) const;
    void displayConfirmed(int trainNumber) const;
    void displayWaiting(int trainNumber) const;
    void showSeatAvailability(int trainNumber) const;
    void searchTrainsByRoute(const std::string& fromQuery, const std::string& toQuery) const;
};

#endif // RESERVATION_SYSTEM_H
`;

const RESERVATION_SYSTEM_CPP = `#include "ReservationSystem.h"
#include <algorithm>
#include <cctype>
#include <ctime>
#include <iomanip>
#include <iostream>
#include <sstream>

static std::string toLowerCopy(const std::string& s) {
    std::string out = s;
    std::transform(out.begin(), out.end(), out.begin(),
                   [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
    return out;
}

Train::Train()
    : trainNumber(0), stopCount(0), totalSeats(0), maxWaiting(0), seats(nullptr) {}

Train::~Train() {
    delete[] seats;
    seats = nullptr;
}

void Train::init(int num, const std::string& name, const std::string& rt,
                 const std::string names[], const std::string codes[], int count,
                 int seatsCap, int wlCap) {
    delete[] seats;
    trainNumber = num;
    trainName = name;
    route = rt;
    stopCount = (count > MAX_STOPS) ? MAX_STOPS : count;
    for (int i = 0; i < stopCount; ++i) {
        stopNames[i] = names[i];
        stopCodes[i] = codes[i];
    }
    totalSeats = seatsCap;
    maxWaiting = wlCap;
    seats = new bool[totalSeats + 1];
    for (int i = 0; i <= totalSeats; ++i) {
        seats[i] = false;
    }
}

int Train::findStopIndex(const std::string& query, int startIdx) const {
    std::string q = toLowerCopy(query);
    if (q.empty()) return -1;
    for (int i = startIdx; i < stopCount; ++i) {
        std::string n = toLowerCopy(stopNames[i]);
        std::string c = toLowerCopy(stopCodes[i]);
        if (n.find(q) != std::string::npos || c == q) {
            return i;
        }
    }
    return -1;
}

// Scans 1..totalSeats to reuse the lowest available seat number: O(S).
int Train::findLowestFreeSeat() const {
    for (int s = 1; s <= totalSeats; ++s) {
        if (!seats[s]) {
            return s;
        }
    }
    return -1;
}

int Train::countAvailableSeats() const {
    int freeCount = 0;
    for (int s = 1; s <= totalSeats; ++s) {
        if (!seats[s]) ++freeCount;
    }
    return freeCount;
}

ReservationSystem::ReservationSystem(int seatsPerTrain, int maxWaitingPerTrain)
    : nextPnrNumber(1001) {
    const std::string rNames[5] = { "Mumbai Central", "Surat", "Vadodara", "Kota", "New Delhi" };
    const std::string rCodes[5] = { "MMCT", "ST", "BRC", "KOTA", "NDLS" };
    trains[0].init(12951, "Rajdhani Express", "Mumbai Central -> New Delhi", rNames, rCodes, 5, seatsPerTrain, maxWaitingPerTrain);

    const std::string sNames[5] = { "Mumbai Central", "Borivali", "Surat", "Vadodara", "Ahmedabad" };
    const std::string sCodes[5] = { "MMCT", "BVI", "ST", "BRC", "ADI" };
    trains[1].init(12009, "Shatabdi Express", "Mumbai Central -> Ahmedabad", sNames, sCodes, 5, seatsPerTrain, maxWaitingPerTrain);

    const std::string dNames[5] = { "Mumbai Central", "Nagpur", "Bilaspur", "Tatanagar", "Howrah" };
    const std::string dCodes[5] = { "MMCT", "NGP", "BSP", "TATA", "HWH" };
    trains[2].init(12267, "Duronto Express", "Mumbai Central -> Howrah", dNames, dCodes, 5, seatsPerTrain, maxWaitingPerTrain);
}

std::string ReservationSystem::generatePNR() {
    return "PNR" + std::to_string(nextPnrNumber++);
}

std::string ReservationSystem::getCurrentTimeString() const {
    std::time_t now = std::time(nullptr);
    std::tm* lt = std::localtime(&now);
    std::ostringstream oss;
    oss << std::setfill('0') << std::setw(2) << lt->tm_hour << ":"
        << std::setw(2) << lt->tm_min << ":"
        << std::setw(2) << lt->tm_sec;
    return oss.str();
}

Train* ReservationSystem::findTrain(int trainNumber) {
    for (int i = 0; i < TRAIN_COUNT; ++i) {
        if (trains[i].trainNumber == trainNumber) return &trains[i];
    }
    return nullptr;
}

const Train* ReservationSystem::findTrain(int trainNumber) const {
    for (int i = 0; i < TRAIN_COUNT; ++i) {
        if (trains[i].trainNumber == trainNumber) return &trains[i];
    }
    return nullptr;
}

bool ReservationSystem::isSystemEmpty() const {
    for (int i = 0; i < TRAIN_COUNT; ++i) {
        if (!trains[i].confirmedList.isEmpty() || !trains[i].waitingQueue.isEmpty()) {
            return false;
        }
    }
    return true;
}

void ReservationSystem::listTrains() const {
    std::cout << "\\nAvailable Trains:\\n";
    for (int i = 0; i < TRAIN_COUNT; ++i) {
        std::cout << "  [" << trains[i].trainNumber << "] "
                  << std::left << std::setw(18) << trains[i].trainName
                  << " (" << trains[i].route << ") | Free: "
                  << trains[i].countAvailableSeats() << "/" << trains[i].totalSeats
                  << " | WL: " << trains[i].waitingQueue.size() << "/" << trains[i].maxWaiting << "\\n";
    }
}

bool ReservationSystem::isValidTrain(int trainNumber) const {
    return findTrain(trainNumber) != nullptr;
}

void ReservationSystem::bookTicket(int trainNumber, const std::string& name, int age, char gender) {
    Train* train = findTrain(trainNumber);
    if (!train) {
        std::cout << "[ERROR] Invalid train number.\\n";
        return;
    }

    int freeSeat = train->findLowestFreeSeat();
    if (freeSeat != -1) {
        Passenger p{ generatePNR(), name, age, gender, trainNumber, getCurrentTimeString() };
        train->seats[freeSeat] = true;
        train->confirmedList.insert(p, freeSeat);
        std::cout << "[SUCCESS] Ticket CONFIRMED! PNR: " << p.pnr
                  << " | Train: " << trainNumber
                  << " | Seat: #" << freeSeat << "\\n";
        return;
    }

    if (train->waitingQueue.size() < train->maxWaiting) {
        Passenger p{ generatePNR(), name, age, gender, trainNumber, getCurrentTimeString() };
        int wlPos = train->waitingQueue.enqueue(p);
        std::cout << "[WAITLIST] All seats full. Added to Waiting List! PNR: " << p.pnr
                  << " | Train: " << trainNumber
                  << " | Position: WL" << wlPos << "\\n";
        return;
    }

    std::cout << "[REGRET] Booking Closed / Regret — No seats or waiting slots available on Train "
              << trainNumber << ".\\n";
}

void ReservationSystem::cancelTicket(const std::string& rawPnr) {
    if (isSystemEmpty()) {
        std::cout << "[ERROR] Cancellation failed: System has no active bookings.\\n";
        return;
    }

    std::string pnr = rawPnr;
    std::transform(pnr.begin(), pnr.end(), pnr.begin(),
                   [](unsigned char c) { return static_cast<char>(std::toupper(c)); });

    for (int i = 0; i < TRAIN_COUNT; ++i) {
        Train& train = trains[i];
        Passenger cancelled;
        int freedSeat = -1;

        // 1. Check Confirmed Singly Linked List
        if (train.confirmedList.removeByPNR(pnr, cancelled, freedSeat)) {
            train.seats[freedSeat] = false;
            std::cout << "[CANCELLED] Confirmed ticket " << pnr
                      << " (" << cancelled.name << ") cancelled. Seat #" << freedSeat << " freed.\\n";

            // Automatically promote first waiting passenger (FIFO)
            Passenger promoted;
            if (train.waitingQueue.dequeue(promoted)) {
                train.seats[freedSeat] = true;
                train.confirmedList.insert(promoted, freedSeat);
                std::cout << "[PROMOTED] Waiting passenger " << promoted.name
                          << " (" << promoted.pnr << ") automatically promoted to CONFIRMED Seat #"
                          << freedSeat << "!\\n";
            } else {
                std::cout << "[INFO] Waiting list is empty. Seat #" << freedSeat
                          << " is now available for new bookings.\\n";
            }
            return;
        }

        // 2. Check Waiting List Queue (handles front, middle, or rear removal)
        int oldWl = -1;
        if (train.waitingQueue.removeByPNR(pnr, cancelled, oldWl)) {
            std::cout << "[CANCELLED] Waiting ticket " << pnr
                      << " (" << cancelled.name << ", was WL" << oldWl
                      << ") removed from queue. Remaining waiting list renumbered.\\n";
            return;
        }
    }

    std::cout << "[ERROR] PNR \\"" << pnr << "\\" not found in any train.\\n";
}

void ReservationSystem::checkPnrStatus(const std::string& rawPnr) const {
    std::string pnr = rawPnr;
    std::transform(pnr.begin(), pnr.end(), pnr.begin(),
                   [](unsigned char c) { return static_cast<char>(std::toupper(c)); });

    for (int i = 0; i < TRAIN_COUNT; ++i) {
        const Train& train = trains[i];
        if (ConfirmedNode* cNode = train.confirmedList.findByPNR(pnr)) {
            std::cout << "\\n[PNR STATUS] " << pnr << " -> CONFIRMED\\n"
                      << "  Passenger : " << cNode->data.name << " (" << cNode->data.age
                      << "/" << cNode->data.gender << ")\\n"
                      << "  Train     : " << train.trainNumber << " " << train.trainName << "\\n"
                      << "  Seat No.  : #" << cNode->seatNumber << "\\n"
                      << "  Booked At : " << cNode->data.bookingTime << "\\n";
            return;
        }
        if (WaitingNode* wNode = train.waitingQueue.findByPNR(pnr)) {
            std::cout << "\\n[PNR STATUS] " << pnr << " -> WAITING (WL" << wNode->waitingNumber << ")\\n"
                      << "  Passenger : " << wNode->data.name << " (" << wNode->data.age
                      << "/" << wNode->data.gender << ")\\n"
                      << "  Train     : " << train.trainNumber << " " << train.trainName << "\\n"
                      << "  Queued At : " << wNode->data.bookingTime << "\\n";
            return;
        }
    }
    std::cout << "\\n[PNR STATUS] " << pnr << " -> NOT FOUND\\n";
}

void ReservationSystem::displayConfirmed(int trainNumber) const {
    const Train* train = findTrain(trainNumber);
    if (!train) {
        std::cout << "[ERROR] Invalid train number.\\n";
        return;
    }
    train->confirmedList.display(train->trainNumber, train->trainName, train->totalSeats);
}

void ReservationSystem::displayWaiting(int trainNumber) const {
    const Train* train = findTrain(trainNumber);
    if (!train) {
        std::cout << "[ERROR] Invalid train number.\\n";
        return;
    }
    train->waitingQueue.display(train->trainNumber, train->trainName, train->maxWaiting);
}

void ReservationSystem::showSeatAvailability(int trainNumber) const {
    const Train* train = findTrain(trainNumber);
    if (!train) {
        std::cout << "[ERROR] Invalid train number.\\n";
        return;
    }

    int available = train->countAvailableSeats();
    int booked = train->totalSeats - available;
    std::cout << "\\n=== SEAT AVAILABILITY — " << train->trainNumber << " " << train->trainName << " ===\\n"
              << "Route           : " << train->route << "\\n"
              << "Total Seats     : " << train->totalSeats << "\\n"
              << "Booked Seats    : " << booked << "\\n"
              << "Available Seats : " << available << "\\n"
              << "Waiting Count   : " << train->waitingQueue.size() << " / " << train->maxWaiting << "\\n"
              << "Seat Map        : ";
    for (int s = 1; s <= train->totalSeats; ++s) {
        std::cout << "[S" << s << ":" << (train->seats[s] ? "BOOK" : "FREE") << "] ";
    }
    std::cout << "\\n";
}

// Searches all trains whose ordered stop list contains fromQuery before toQuery.
void ReservationSystem::searchTrainsByRoute(const std::string& fromQuery, const std::string& toQuery) const {
    std::cout << "\\n=== TRAIN ROUTE SEARCH: \\"" << fromQuery << "\\" -> \\"" << toQuery << "\\" ===\\n";
    int matchCount = 0;

    for (int i = 0; i < TRAIN_COUNT; ++i) {
        const Train& train = trains[i];
        int fromIdx = train.findStopIndex(fromQuery, 0);
        if (fromIdx == -1) continue;

        int toIdx = train.findStopIndex(toQuery, fromIdx + 1);
        if (toIdx == -1) continue;

        ++matchCount;
        int freeSeats = train.countAvailableSeats();
        std::cout << "  [" << train.trainNumber << "] " << std::left << std::setw(18) << train.trainName
                  << " | " << train.stopNames[fromIdx] << " (" << train.stopCodes[fromIdx] << ") -> "
                  << train.stopNames[toIdx] << " (" << train.stopCodes[toIdx] << ") | ";
        if (freeSeats > 0) {
            std::cout << "AVAILABLE (" << freeSeats << "/" << train.totalSeats << " free)\\n";
        } else if (train.waitingQueue.size() < train.maxWaiting) {
            std::cout << "WAITLIST (WL" << (train.waitingQueue.size() + 1) << ")\\n";
        } else {
            std::cout << "REGRET / FULL\\n";
        }
    }

    if (matchCount == 0) {
        std::cout << "  No direct trains found connecting these locations in this direction.\\n";
    }
}
`;

const MAIN_CPP = `#include "ReservationSystem.h"
#include <cctype>
#include <iostream>
#include <limits>
#include <string>

static std::string trim(const std::string& s) {
    size_t start = s.find_first_not_of(" \\t\\r\\n");
    if (start == std::string::npos) return "";
    size_t end = s.find_last_not_of(" \\t\\r\\n");
    return s.substr(start, end - start + 1);
}

static bool readInt(const std::string& prompt, int& outValue) {
    std::cout << prompt;
    if (!(std::cin >> outValue)) {
        std::cin.clear();
        std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\\n');
        return false;
    }
    std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\\n');
    return true;
}

static int promptTrainNumber(const ReservationSystem& sys) {
    sys.listTrains();
    int trainNo = 0;
    while (true) {
        if (!readInt("Enter Train Number (12951 / 12009 / 12267): ", trainNo)) {
            std::cout << "[ERROR] Please enter a valid numeric train number.\\n";
            continue;
        }
        if (sys.isValidTrain(trainNo)) {
            return trainNo;
        }
        std::cout << "[ERROR] Train not found. Try 12951, 12009, or 12267.\\n";
    }
}

static void printMenu() {
    std::cout << "\\n==============================================\\n"
              << "   RAILWAY RESERVATION WAITING LIST SYSTEM\\n"
              << "==============================================\\n"
              << "  1. Book Ticket\\n"
              << "  2. Cancel Ticket (by PNR)\\n"
              << "  3. Check PNR Status\\n"
              << "  4. Display Confirmed Passengers\\n"
              << "  5. Display Waiting List\\n"
              << "  6. Show Seat Availability\\n"
              << "  7. Exit\\n"
              << "  8. Search Trains (From -> To)\\n"
              << "----------------------------------------------\\n";
}

int main() {
    // Configurable capacities: 5 seats & 5 waiting list slots per train
    const int SEATS_PER_TRAIN = 5;
    const int MAX_WAITING_PER_TRAIN = 5;

    ReservationSystem system(SEATS_PER_TRAIN, MAX_WAITING_PER_TRAIN);

    while (true) {
        printMenu();
        int choice = 0;
        if (!readInt("Enter choice (1-8): ", choice)) {
            std::cout << "[ERROR] Invalid input. Please enter a number from 1 to 8.\\n";
            continue;
        }

        if (choice == 1) {
            int trainNo = promptTrainNumber(system);

            std::string name;
            while (true) {
                std::cout << "Enter Passenger Name: ";
                std::getline(std::cin, name);
                name = trim(name);
                if (!name.empty()) break;
                std::cout << "[ERROR] Name cannot be empty.\\n";
            }

            int age = 0;
            while (true) {
                if (!readInt("Enter Age (1-120): ", age) || age < 1 || age > 120) {
                    std::cout << "[ERROR] Invalid age. Must be an integer between 1 and 120.\\n";
                    continue;
                }
                break;
            }

            char gender = 'M';
            while (true) {
                std::cout << "Enter Gender (M/F/O): ";
                std::string gLine;
                std::getline(std::cin, gLine);
                gLine = trim(gLine);
                if (gLine.size() == 1) {
                    char g = static_cast<char>(std::toupper(static_cast<unsigned char>(gLine[0])));
                    if (g == 'M' || g == 'F' || g == 'O') {
                        gender = g;
                        break;
                    }
                }
                std::cout << "[ERROR] Invalid gender. Enter M, F, or O.\\n";
            }

            system.bookTicket(trainNo, name, age, gender);
        } else if (choice == 2) {
            std::cout << "Enter PNR to cancel (e.g., PNR1002): ";
            std::string pnr;
            std::getline(std::cin, pnr);
            pnr = trim(pnr);
            if (pnr.empty()) {
                std::cout << "[ERROR] PNR cannot be empty.\\n";
            } else {
                system.cancelTicket(pnr);
            }
        } else if (choice == 3) {
            std::cout << "Enter PNR to check (e.g., PNR1001): ";
            std::string pnr;
            std::getline(std::cin, pnr);
            pnr = trim(pnr);
            if (pnr.empty()) {
                std::cout << "[ERROR] PNR cannot be empty.\\n";
            } else {
                system.checkPnrStatus(pnr);
            }
        } else if (choice == 4) {
            int trainNo = promptTrainNumber(system);
            system.displayConfirmed(trainNo);
        } else if (choice == 5) {
            int trainNo = promptTrainNumber(system);
            system.displayWaiting(trainNo);
        } else if (choice == 6) {
            int trainNo = promptTrainNumber(system);
            system.showSeatAvailability(trainNo);
        } else if (choice == 7) {
            std::cout << "\\nExiting Railway Reservation System...\\n"
                      << "Destructors (~ConfirmedList, ~WaitingQueue, ~Train) will free all heap memory.\\n";
            break;
        } else if (choice == 8) {
            std::string fromLoc, toLoc;
            std::cout << "Enter Departure Location or Code (e.g., Mumbai Central, Surat, ST): ";
            std::getline(std::cin, fromLoc);
            fromLoc = trim(fromLoc);
            std::cout << "Enter Destination Location or Code (e.g., New Delhi, Ahmedabad, Howrah): ";
            std::getline(std::cin, toLoc);
            toLoc = trim(toLoc);
            if (fromLoc.empty() || toLoc.empty()) {
                std::cout << "[ERROR] Both departure and destination locations are required.\\n";
            } else {
                system.searchTrainsByRoute(fromLoc, toLoc);
            }
        } else {
            std::cout << "[ERROR] Choice out of range. Enter a number from 1 to 8.\\n";
        }
    }

    return 0;
}
`;

// Single-file bundle combining all modules cleanly without local #include directives
function stripLocalIncludes(src: string): string {
  return src
    .replace(/#ifndef [A-Z0-9_]+\n#define [A-Z0-9_]+\n/g, '')
    .replace(/#endif \/\/ [A-Z0-9_]+\n?/g, '')
    .replace(/#include "(Passenger|ConfirmedList|WaitingQueue|ReservationSystem)\.h"\n/g, '')
    .replace(/#include <[a-z]+>\n/g, '')
    .trim();
}

const SINGLE_FILE_BUNDLE = `// ============================================================================
// Railway Reservation Waiting List System (Single-File C++17 Bundle)
// Compile: g++ -std=c++17 -Wall -Wextra railway_reservation.cpp -o railway
// Run    : ./railway
// ============================================================================

#include <algorithm>
#include <cctype>
#include <ctime>
#include <iomanip>
#include <iostream>
#include <limits>
#include <sstream>
#include <string>

// --- Module 1: Passenger.h ---
${stripLocalIncludes(PASSENGER_H)}

// --- Module 2: ConfirmedList (Singly Linked List) ---
${stripLocalIncludes(CONFIRMED_LIST_H)}

${stripLocalIncludes(CONFIRMED_LIST_CPP)}

// --- Module 3: WaitingQueue (Linked-List FIFO Queue) ---
${stripLocalIncludes(WAITING_QUEUE_H)}

${stripLocalIncludes(WAITING_QUEUE_CPP)}

// --- Module 4: ReservationSystem (3 Trains + Seat Array) ---
${stripLocalIncludes(RESERVATION_SYSTEM_H)}

${stripLocalIncludes(RESERVATION_SYSTEM_CPP)}

// --- Module 5: Menu UI (main.cpp) ---
${stripLocalIncludes(MAIN_CPP)}
`;

function countLines(s: string): number {
  return s.trimEnd().split('\n').length;
}

export const CPP_SOURCE_FILES: CppFileModule[] = [
  {
    id: 'single',
    filename: 'railway_reservation.cpp',
    role: 'Complete Single-File Bundle (Fastest to Compile)',
    lines: countLines(SINGLE_FILE_BUNDLE),
    code: SINGLE_FILE_BUNDLE,
  },
  {
    id: 'passenger_h',
    filename: 'Passenger.h',
    role: 'Passenger Data Struct',
    lines: countLines(PASSENGER_H),
    code: PASSENGER_H,
  },
  {
    id: 'confirmed_h',
    filename: 'ConfirmedList.h',
    role: 'Singly Linked List Header',
    lines: countLines(CONFIRMED_LIST_H),
    code: CONFIRMED_LIST_H,
  },
  {
    id: 'confirmed_cpp',
    filename: 'ConfirmedList.cpp',
    role: 'Singly Linked List Implementation',
    lines: countLines(CONFIRMED_LIST_CPP),
    code: CONFIRMED_LIST_CPP,
  },
  {
    id: 'waiting_h',
    filename: 'WaitingQueue.h',
    role: 'Linked-List FIFO Queue Header',
    lines: countLines(WAITING_QUEUE_H),
    code: WAITING_QUEUE_H,
  },
  {
    id: 'waiting_cpp',
    filename: 'WaitingQueue.cpp',
    role: 'Linked-List FIFO Queue Implementation',
    lines: countLines(WAITING_QUEUE_CPP),
    code: WAITING_QUEUE_CPP,
  },
  {
    id: 'system_h',
    filename: 'ReservationSystem.h',
    role: '3-Train Manager & Seat Array Header',
    lines: countLines(RESERVATION_SYSTEM_H),
    code: RESERVATION_SYSTEM_H,
  },
  {
    id: 'system_cpp',
    filename: 'ReservationSystem.cpp',
    role: '3-Train Booking, Cancel & Promotion Logic',
    lines: countLines(RESERVATION_SYSTEM_CPP),
    code: RESERVATION_SYSTEM_CPP,
  },
  {
    id: 'main_cpp',
    filename: 'main.cpp',
    role: 'Console Menu & Input Validation UI',
    lines: countLines(MAIN_CPP),
    code: MAIN_CPP,
  },
];

export const SAMPLE_RUN_TRANSCRIPT = `$ g++ -std=c++17 -Wall -Wextra main.cpp ConfirmedList.cpp WaitingQueue.cpp ReservationSystem.cpp -o railway
$ ./railway

==============================================
   RAILWAY RESERVATION WAITING LIST SYSTEM
==============================================
  1. Book Ticket
  2. Cancel Ticket (by PNR)
  3. Check PNR Status
  4. Display Confirmed Passengers
  5. Display Waiting List
  6. Show Seat Availability
  7. Exit
----------------------------------------------
Enter choice (1-7): 1

Available Trains:
  [12951] Rajdhani Express   (Mumbai Central -> New Delhi) | Free: 5/5 | WL: 0/5
  [12009] Shatabdi Express   (Mumbai Central -> Ahmedabad) | Free: 5/5 | WL: 0/5
  [12267] Duronto Express    (Mumbai Central -> Howrah)    | Free: 5/5 | WL: 0/5
Enter Train Number (12951 / 12009 / 12267): 12951
Enter Passenger Name: Aarav Sharma
Enter Age (1-120): 24
Enter Gender (M/F/O): M
[SUCCESS] Ticket CONFIRMED! PNR: PNR1001 | Train: 12951 | Seat: #1

... (Booking 4 more passengers on Train 12951 fills Seats #2, #3, #4, #5) ...
[SUCCESS] Ticket CONFIRMED! PNR: PNR1002 | Train: 12951 | Seat: #2  (Meera Nair)
[SUCCESS] Ticket CONFIRMED! PNR: PNR1003 | Train: 12951 | Seat: #3  (Rohan Verma)
[SUCCESS] Ticket CONFIRMED! PNR: PNR1004 | Train: 12951 | Seat: #4  (Ananya Iyer)
[SUCCESS] Ticket CONFIRMED! PNR: PNR1005 | Train: 12951 | Seat: #5  (Kabir Patel)

--- Seats Full -> Next bookings enter FIFO Waiting Queue ---
Enter choice (1-7): 1
Train: 12951 | Name: Priya Menon | Age: 29 | Gender: F
[WAITLIST] All seats full. Added to Waiting List! PNR: PNR1006 | Train: 12951 | Position: WL1

Enter choice (1-7): 1
Train: 12951 | Name: Devansh Joshi | Age: 34 | Gender: M
[WAITLIST] All seats full. Added to Waiting List! PNR: PNR1007 | Train: 12951 | Position: WL2

--- Cancel Confirmed Ticket PNR1002 (Seat #2) -> Automatic FIFO Promotion ---
Enter choice (1-7): 2
Enter PNR to cancel (e.g., PNR1002): PNR1002
[CANCELLED] Confirmed ticket PNR1002 (Meera Nair) cancelled. Seat #2 freed.
[PROMOTED] Waiting passenger Priya Menon (PNR1006) automatically promoted to CONFIRMED Seat #2!

--- Verify Updated Confirmed List (Choice 4 -> Train 12951) ---
=== CONFIRMED PASSENGERS — 12951 Rajdhani Express ===
+---------+--------------------+-----+-----+------+----------+
| PNR     | Name               | Age | Gen | Seat | Booked   |
+---------+--------------------+-----+-----+------+----------+
| PNR1001 | Aarav Sharma       |  24 | M   | #1   | 10:14:02 |
| PNR1003 | Rohan Verma        |  27 | M   | #3   | 10:14:19 |
| PNR1004 | Ananya Iyer        |  22 | F   | #4   | 10:14:28 |
| PNR1005 | Kabir Patel        |  31 | M   | #5   | 10:14:35 |
| PNR1006 | Priya Menon        |  29 | F   | #2   | 10:14:47 |
+---------+--------------------+-----+-----+------+----------+
Total Confirmed: 5 / 5

--- Verify Waiting List Renumbered (Choice 5 -> Train 12951) ---
=== WAITING LIST (FIFO QUEUE) — 12951 Rajdhani Express ===
+------+---------+--------------------+-----+-----+----------+
| WL#  | PNR     | Name               | Age | Gen | Queued   |
+------+---------+--------------------+-----+-----+----------+
| WL1  | PNR1007 | Devansh Joshi      |  34 | M   | 10:14:55 |
+------+---------+--------------------+-----+-----+----------+
Total Waiting: 1 / 5

--- Check Seat Availability (Choice 6 -> Train 12951) ---
=== SEAT AVAILABILITY — 12951 Rajdhani Express ===
Route           : Mumbai Central -> New Delhi
Total Seats     : 5
Booked Seats    : 5
Available Seats : 0
Waiting Count   : 1 / 5
Seat Map        : [S1:BOOK] [S2:BOOK] [S3:BOOK] [S4:BOOK] [S5:BOOK]`;

export interface ComplexityRow {
  operation: string;
  structure: string;
  timeComplexity: string;
  spaceComplexity: string;
  notes: string;
}

export const COMPLEXITY_ROWS: ComplexityRow[] = [
  {
    operation: 'Book Ticket (Seat Free)',
    structure: 'Boolean Seat Array + Singly Linked List',
    timeComplexity: 'O(S + N)',
    spaceComplexity: 'O(1)',
    notes: 'Scans seats[1..S] for lowest free seat, then traverses N nodes to append at tail (O(1) if a tail pointer is maintained).',
  },
  {
    operation: 'Book Ticket (Waiting List)',
    structure: 'Linked-List FIFO Queue',
    timeComplexity: 'O(S + 1)',
    spaceComplexity: 'O(1)',
    notes: 'Confirms all S seats are occupied, then enqueues at rear pointer in O(1).',
  },
  {
    operation: 'Cancel Confirmed + Promote WL1',
    structure: 'Singly Linked List + FIFO Queue',
    timeComplexity: 'O(N + W)',
    spaceComplexity: 'O(1)',
    notes: 'Linear search & unlink in ConfirmedList O(N), O(1) dequeue() of WL1, O(W) renumber of remaining W waiting nodes, and O(N) insert into ConfirmedList.',
  },
  {
    operation: 'Cancel Waiting Passenger (Middle)',
    structure: 'Linked-List FIFO Queue',
    timeComplexity: 'O(W)',
    spaceComplexity: 'O(1)',
    notes: 'Traverses up to W nodes to unlink target PNR, updates rear if tail is removed, then renumbers remaining nodes.',
  },
  {
    operation: 'Check PNR Status',
    structure: 'Singly Linked List + FIFO Queue',
    timeComplexity: 'O(T · (N + W))',
    spaceComplexity: 'O(1)',
    notes: 'Searches across T trains (T = 3 constant -> O(N + W)) in confirmed list first, then waiting queue.',
  },
  {
    operation: 'Display Confirmed / Waiting',
    structure: 'Singly Linked List / Queue',
    timeComplexity: 'O(N) / O(W)',
    spaceComplexity: 'O(1)',
    notes: 'Visits every node once from head (or front) until nullptr.',
  },
  {
    operation: 'Show Seat Availability',
    structure: 'Boolean Seat Array',
    timeComplexity: 'O(S)',
    spaceComplexity: 'O(1)',
    notes: 'Single linear pass over seats[1..S] to count free seats and print the seat map.',
  },
];

export interface VivaQuestion {
  id: number;
  question: string;
  answer: string;
  conceptTag: string;
}

export const VIVA_QUESTIONS: VivaQuestion[] = [
  {
    id: 1,
    conceptTag: 'FIFO Queue Fairness',
    question: 'Why did you use a Queue for the waiting list instead of a Stack or an Array?',
    answer:
      'A Queue strictly enforces First-In, First-Out (FIFO) ordering, which guarantees booking fairness: the passenger who joined the waiting list first (WL1 at front) is always promoted first when a seat opens. Using a linked-list-backed queue also avoids shifting elements on dequeue (unlike a static array) and supports O(1) enqueue at rear and O(1) dequeue at front.',
  },
  {
    id: 2,
    conceptTag: 'Linked List vs Array',
    question: 'Why store confirmed passengers in a Singly Linked List rather than a fixed-size array?',
    answer:
      'Confirmed bookings undergo frequent arbitrary-position cancellations (by PNR). In an array, deleting a passenger in the middle requires shifting subsequent elements or leaving fragmented gaps. A Singly Linked List handles insertion and deletion dynamically by re-linking two pointers without shifting data, and allocates heap memory only for active passengers.',
  },
  {
    id: 3,
    conceptTag: 'Queue Edge Case',
    question: 'How does your WaitingQueue handle cancelling a passenger from the middle or the very end of the queue?',
    answer:
      'While standard queues only expose enqueue and dequeue, real railway passengers can cancel from any waiting position. Our removeByPNR() traverses with prev and curr pointers, unlinks curr (prev->next = curr->next), explicitly updates rear = prev if the deleted node was the last node (preventing a dangling rear pointer), frees curr with delete, and calls renumber() so WL numbers remain contiguous (WL1, WL2...).',
  },
  {
    id: 4,
    conceptTag: 'Seat Reuse Strategy',
    question: 'Why use a boolean array for seat tracking instead of a stack of freed seats?',
    answer:
      'The specification asks to assign the lowest free seat number when booking. Scanning a 1-indexed boolean array seats[1..totalSeats] always finds the lowest available seat deterministically in O(S) time, directly powers the visual seat map, and lets a promoted waiting passenger inherit the exact seat number vacated by a cancelled confirmed ticket.',
  },
  {
    id: 5,
    conceptTag: 'C++ Memory Safety',
    question: 'How do you guarantee zero memory leaks and prevent double-free bugs in C++?',
    answer:
      'Every ConfirmedNode and WaitingNode created with new is paired with delete during removal (removeByPNR / dequeue) and inside class destructors (~ConfirmedList and ~WaitingQueue walk their chains and delete every node). The Train destructor calls delete[] seats. Additionally, copy constructors and copy assignment operators are explicitly deleted (= delete) to prevent shallow-copy double-frees.',
  },
  {
    id: 6,
    conceptTag: 'Optimization Trade-off',
    question: 'How could you optimize PNR search or confirmed insertion if a train scaled to 10,000 seats?',
    answer:
      'Maintaining a tail pointer in ConfirmedList drops insertion from O(N) to O(1). For fast PNR lookup and cancellation at scale, you could pair a Doubly Linked List with a custom Hash Table mapping PNR -> Node*, reducing search and deletion to O(1) average time while preserving O(1) pointer unlinking.',
  },
];
