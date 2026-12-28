// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice A single-deliverable TESTNET prototype. No platform administrator can move deposits.
/// @dev Every participant must read and accept the fixed reviewer and timeout policy.
contract FieldworkEscrow is ReentrancyGuard {
    using SafeERC20 for IERC20;
    enum State { Proposed, Accepted, Funded, Submitted, Disputed, Settled, Refunded, Cancelled }
    struct Agreement {
        address client;
        address professional;
        address reviewer;
        uint256 amount;
        uint64 dueAt;
        uint64 reviewWindow;
        uint64 disputeWindow;
        uint64 submittedAt;
        uint64 disputedAt;
        bytes32 termsHash;
        bytes32 evidenceHash;
        State state;
    }
    struct Cancellation { address proposer; uint256 professionalAmount; }
    struct Settlement { uint256 professionalAmount; uint256 clientAmount; uint64 settledAt; string reason; }
    IERC20 public immutable token;
    uint256 public nextId = 1;
    uint256 public totalEscrowed;
    uint64 public constant GRACE_PERIOD = 1 days;
    mapping(uint256 => Agreement) private records;
    mapping(uint256 => Cancellation) public cancellations;
    mapping(uint256 => Settlement) public settlements;

    event Created(uint256 indexed id, address indexed client, address indexed professional, bytes32 termsHash);
    event Accepted(uint256 indexed id);
    event Funded(uint256 indexed id, uint256 amount);
    event Submitted(uint256 indexed id, bytes32 evidenceHash);
    event Disputed(uint256 indexed id, address indexed raisedBy);
    event Settled(uint256 indexed id, uint256 professionalAmount, uint256 clientAmount, string reason);
    event CancellationProposed(uint256 indexed id, address proposer, uint256 professionalAmount);
    event UnfundedCancelled(uint256 indexed id);

    error NotAuthorized();
    error InvalidTerms();
    error InvalidState();
    error OutsideWindow();

    constructor(IERC20 paymentToken) {
        if (address(paymentToken) == address(0)) revert InvalidTerms();
        token = paymentToken;
    }
    function getAgreement(uint256 id) public view returns (Agreement memory) {
        if (id == 0 || id >= nextId) revert InvalidTerms();
        return records[id];
    }
    /// @notice Creating the agreement is the client's acceptance of these fixed terms.
    function create(address professional, address reviewer, uint256 amount, uint64 dueAt, uint64 reviewWindow, uint64 disputeWindow, bytes32 termsHash) external returns (uint256 id) {
        if (professional == address(0) || reviewer == address(0) || professional == msg.sender || reviewer == msg.sender || reviewer == professional || amount == 0 || termsHash == bytes32(0)) revert InvalidTerms();
        if (dueAt <= block.timestamp || dueAt > block.timestamp + 365 days || reviewWindow < 1 hours || reviewWindow > 30 days || disputeWindow < 1 days || disputeWindow > 30 days) revert InvalidTerms();
        id = nextId++;
        records[id] = Agreement(msg.sender, professional, reviewer, amount, dueAt, reviewWindow, disputeWindow, 0, 0, termsHash, bytes32(0), State.Proposed);
        emit Created(id, msg.sender, professional, termsHash);
    }
    function accept(uint256 id) external {
        Agreement storage a = records[id];
        if (msg.sender != a.professional) revert NotAuthorized();
        if (a.state != State.Proposed) revert InvalidState();
        if (block.timestamp >= a.dueAt) revert OutsideWindow();
        a.state = State.Accepted;
        emit Accepted(id);
    }
    function fund(uint256 id) external nonReentrant {
        Agreement storage a = records[id];
        if (msg.sender != a.client) revert NotAuthorized();
        if (a.state != State.Accepted) revert InvalidState();
        if (block.timestamp >= a.dueAt) revert OutsideWindow();
        a.state = State.Funded;
        totalEscrowed += a.amount;
        uint256 beforeBalance = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender, address(this), a.amount);
        if (token.balanceOf(address(this)) - beforeBalance != a.amount) revert InvalidTerms();
        emit Funded(id, a.amount);
    }
    function submit(uint256 id, bytes32 evidenceHash) external {
        Agreement storage a = records[id];
        if (msg.sender != a.professional) revert NotAuthorized();
        if (a.state != State.Funded) revert InvalidState();
        if (block.timestamp > uint256(a.dueAt) + GRACE_PERIOD) revert OutsideWindow();
        if (evidenceHash == bytes32(0)) revert InvalidTerms();
        a.evidenceHash = evidenceHash;
        a.submittedAt = uint64(block.timestamp);
        a.state = State.Submitted;
        delete cancellations[id];
        emit Submitted(id, evidenceHash);
    }
    function approve(uint256 id) external nonReentrant {
        Agreement storage a = records[id];
        if (msg.sender != a.client) revert NotAuthorized();
        if (a.state != State.Submitted) revert InvalidState();
        _settle(id, a.amount, State.Settled, "client-approved");
    }
    function claimAfterReview(uint256 id) external nonReentrant {
        Agreement storage a = records[id];
        if (msg.sender != a.professional) revert NotAuthorized();
        if (a.state != State.Submitted) revert InvalidState();
        if (block.timestamp < uint256(a.submittedAt) + a.reviewWindow) revert OutsideWindow();
        _settle(id, a.amount, State.Settled, "review-expired");
    }
    function refundUndelivered(uint256 id) external nonReentrant {
        Agreement storage a = records[id];
        if (msg.sender != a.client) revert NotAuthorized();
        if (a.state != State.Funded) revert InvalidState();
        if (block.timestamp <= uint256(a.dueAt) + GRACE_PERIOD) revert OutsideWindow();
        _settle(id, 0, State.Refunded, "delivery-expired");
    }
    function dispute(uint256 id) external {
        Agreement storage a = records[id];
        _participant(a);
        if (a.state != State.Submitted) revert InvalidState();
        if (block.timestamp >= uint256(a.submittedAt) + a.reviewWindow) revert OutsideWindow();
        a.state = State.Disputed;
        a.disputedAt = uint64(block.timestamp);
        delete cancellations[id];
        emit Disputed(id, msg.sender);
    }
    function resolve(uint256 id, bool payProfessional) external nonReentrant {
        Agreement storage a = records[id];
        if (msg.sender != a.reviewer) revert NotAuthorized();
        if (a.state != State.Disputed) revert InvalidState();
        if (block.timestamp >= uint256(a.disputedAt) + a.disputeWindow) revert OutsideWindow();
        _settle(id, payProfessional ? a.amount : 0, payProfessional ? State.Settled : State.Refunded, "reviewer-resolved");
    }
    /// @notice Fixed experimental fallback: half to the professional, rounding remainder to client.
    function resolveExpiredDispute(uint256 id) external nonReentrant {
        Agreement storage a = records[id];
        _participant(a);
        if (a.state != State.Disputed) revert InvalidState();
        if (block.timestamp < uint256(a.disputedAt) + a.disputeWindow) revert OutsideWindow();
        _settle(id, a.amount / 2, State.Settled, "reviewer-timeout-split");
    }
    function proposeCancellation(uint256 id, uint256 professionalAmount) external {
        Agreement storage a = records[id];
        _participant(a);
        if (a.state != State.Funded && a.state != State.Submitted && a.state != State.Disputed) revert InvalidState();
        if (professionalAmount > a.amount) revert InvalidTerms();
        cancellations[id] = Cancellation(msg.sender, professionalAmount);
        emit CancellationProposed(id, msg.sender, professionalAmount);
    }
    function acceptCancellation(uint256 id, uint256 expectedProfessionalAmount) external nonReentrant {
        Agreement storage a = records[id];
        _participant(a);
        Cancellation memory proposal = cancellations[id];
        if (proposal.proposer == address(0) || proposal.proposer == msg.sender) revert NotAuthorized();
        if (proposal.professionalAmount != expectedProfessionalAmount) revert InvalidTerms();
        if (a.state != State.Funded && a.state != State.Submitted && a.state != State.Disputed) revert InvalidState();
        _settle(id, proposal.professionalAmount, State.Cancelled, "mutual-cancellation");
    }
    function cancelUnfunded(uint256 id) external {
        Agreement storage a = records[id];
        _participant(a);
        if (a.state != State.Proposed && a.state != State.Accepted) revert InvalidState();
        a.state = State.Cancelled;
        emit UnfundedCancelled(id);
    }
    function _participant(Agreement storage a) private view {
        if (msg.sender != a.client && msg.sender != a.professional) revert NotAuthorized();
    }
    function _settle(uint256 id, uint256 professionalAmount, State finalState, string memory reason) private {
        Agreement storage a = records[id];
        uint256 clientAmount = a.amount - professionalAmount;
        a.state = finalState;
        totalEscrowed -= a.amount;
        delete cancellations[id];
        settlements[id] = Settlement(professionalAmount, clientAmount, uint64(block.timestamp), reason);
        if (professionalAmount > 0) token.safeTransfer(a.professional, professionalAmount);
        if (clientAmount > 0) token.safeTransfer(a.client, clientAmount);
        emit Settled(id, professionalAmount, clientAmount, reason);
    }
}
