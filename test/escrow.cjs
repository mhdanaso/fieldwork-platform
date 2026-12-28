const assert = require("node:assert/strict");
const { ethers, network } = require("hardhat");
const HOUR = 3600; const DAY = HOUR * 24;
describe("Fieldwork single-deliverable escrow", function () {
  let token, escrow, client, worker, reviewer, outsider, deadline;
  const terms = ethers.id("A fixed deliverable and an accepted payment policy");
  const evidence = ethers.id("A submitted delivery snapshot");
  beforeEach(async function () {
    [client, worker, reviewer, outsider] = await ethers.getSigners();
    token = await (await ethers.getContractFactory("FieldworkTestToken")).deploy();
    escrow = await (await ethers.getContractFactory("FieldworkEscrow")).deploy(await token.getAddress());
    await token.connect(client).claim();
    deadline = (await ethers.provider.getBlock("latest")).timestamp + 7 * DAY;
  });
  async function create(amount = 101n) {
    const id = await escrow.nextId();
    await escrow.connect(client).create(worker.address, reviewer.address, amount, deadline, HOUR, DAY, terms);
    return id;
  }
  async function funded(amount = 101n) {
    const id = await create(amount); await escrow.connect(worker).accept(id);
    await token.connect(client).approve(await escrow.getAddress(), amount);
    await escrow.connect(client).fund(id); return id;
  }
  async function at(timestamp) { await network.provider.send("evm_setNextBlockTimestamp", [Number(timestamp)]); }
  async function stored(id) { return escrow.getAgreement(id); }
  it("requires distinct, nonzero roles, a meaningful commitment and bounded times", async function () {
    await assert.rejects(() => escrow.create(client.address, reviewer.address, 100, deadline, HOUR, DAY, terms));
    await assert.rejects(() => escrow.create(worker.address, worker.address, 100, deadline, HOUR, DAY, terms));
    await assert.rejects(() => escrow.create(worker.address, reviewer.address, 0, deadline, HOUR, DAY, terms));
    await assert.rejects(() => escrow.create(worker.address, reviewer.address, 100, deadline, 0, DAY, terms));
    await assert.rejects(() => escrow.create(worker.address, reviewer.address, 100, deadline, HOUR, DAY, ethers.ZeroHash));
  });
  it("only the selected professional accepts and only the client funds", async function () {
    const id = await create();
    await assert.rejects(() => escrow.connect(outsider).accept(id));
    await assert.rejects(() => escrow.fund(id));
    await escrow.connect(worker).accept(id);
    await assert.rejects(() => escrow.connect(worker).fund(id));
    await assert.rejects(() => escrow.fund(id)); // no allowance
    assert.equal((await stored(id)).state, 1n);
    assert.equal(await escrow.totalEscrowed(), 0n);
  });
  it("settles the exact approved deposit and rejects a duplicate payout", async function () {
    const id = await funded();
    await assert.rejects(() => escrow.connect(outsider).submit(id, evidence));
    await escrow.connect(worker).submit(id, evidence);
    await assert.rejects(() => escrow.connect(worker).approve(id));
    await escrow.connect(client).approve(id);
    assert.equal(await token.balanceOf(worker.address), 101n);
    assert.equal(await escrow.totalEscrowed(), 0n);
    assert.equal((await stored(id)).state, 5n);
    await assert.rejects(() => escrow.approve(id));
    await assert.rejects(() => escrow.connect(worker).claimAfterReview(id));
  });
  it("does not let an unfunded project start delivery", async function () {
    const id = await create(); await assert.rejects(() => escrow.connect(worker).submit(id, evidence));
  });
  it("rejects empty evidence and prevents replacement of a submitted snapshot", async function () {
    const id = await funded();
    await assert.rejects(() => escrow.connect(worker).submit(id, ethers.ZeroHash));
    await escrow.connect(worker).submit(id, evidence);
    await assert.rejects(() => escrow.connect(worker).submit(id, terms));
    assert.equal((await stored(id)).evidenceHash, evidence);
  });
  it("permits a claim at the review boundary, with no earlier claim", async function () {
    const id = await funded(); await escrow.connect(worker).submit(id, evidence);
    await assert.rejects(() => escrow.connect(worker).claimAfterReview(id));
    const a = await stored(id); await at(a.submittedAt + a.reviewWindow);
    await escrow.connect(worker).claimAfterReview(id);
    assert.equal(await token.balanceOf(worker.address), 101n);
  });
  it("does not allow a new dispute at the expired review boundary", async function () {
    const id = await funded(); await escrow.connect(worker).submit(id, evidence);
    const a = await stored(id); await at(a.submittedAt + a.reviewWindow);
    await assert.rejects(() => escrow.dispute(id));
  });
  it("respects the delivery grace period and then refunds undelivered work", async function () {
    const id = await funded();
    await assert.rejects(() => escrow.refundUndelivered(id));
    await at(deadline + DAY + 1); await escrow.refundUndelivered(id);
    assert.equal((await stored(id)).state, 6n);
    assert.equal(await escrow.totalEscrowed(), 0n);
    assert.equal(await token.balanceOf(worker.address), 0n);
    assert.equal(await token.balanceOf(await escrow.getAddress()), 0n);
  });
  it("rejects late submissions and funding after the due date", async function () {
    const id = await funded(); await at(deadline + DAY + 1);
    await assert.rejects(() => escrow.connect(worker).submit(id, evidence));
    deadline = (await ethers.provider.getBlock("latest")).timestamp + DAY;
    const second = await create(); await escrow.connect(worker).accept(second); await at(deadline);
    await assert.rejects(() => escrow.fund(second));
  });
  it("a dispute freezes normal payment and only the named reviewer resolves", async function () {
    const id = await funded(); await escrow.connect(worker).submit(id, evidence); await escrow.dispute(id);
    await assert.rejects(() => escrow.approve(id));
    await assert.rejects(() => escrow.connect(worker).claimAfterReview(id));
    await assert.rejects(() => escrow.resolve(id, true));
    await assert.rejects(() => escrow.connect(outsider).resolve(id, true));
    await escrow.connect(reviewer).resolve(id, true);
    assert.equal(await token.balanceOf(worker.address), 101n);
  });
  it("the named reviewer can return a disputed deposit", async function () {
    const id = await funded(); await escrow.connect(worker).submit(id, evidence); await escrow.connect(worker).dispute(id);
    await escrow.connect(reviewer).resolve(id, false);
    assert.equal((await stored(id)).state, 6n);
    assert.equal(await escrow.totalEscrowed(), 0n);
  });
  it("uses the disclosed timeout split and deterministically returns the odd unit to client", async function () {
    const id = await funded(); await escrow.connect(worker).submit(id, evidence); await escrow.dispute(id);
    await assert.rejects(() => escrow.resolveExpiredDispute(id));
    const a = await stored(id); await at(a.disputedAt + a.disputeWindow);
    await assert.rejects(() => escrow.connect(reviewer).resolve(id, true));
    await escrow.resolveExpiredDispute(id);
    assert.equal(await token.balanceOf(worker.address), 50n);
    assert.equal(await escrow.totalEscrowed(), 0n);
  });
  it("requires two participants to approve the same cancellation allocation", async function () {
    const id = await funded();
    await assert.rejects(() => escrow.connect(outsider).proposeCancellation(id, 10));
    await escrow.proposeCancellation(id, 30);
    await assert.rejects(() => escrow.acceptCancellation(id, 30));
    await escrow.proposeCancellation(id, 40);
    await assert.rejects(() => escrow.connect(worker).acceptCancellation(id, 30));
    await escrow.connect(worker).acceptCancellation(id, 40);
    assert.equal(await token.balanceOf(worker.address), 40n);
    assert.equal((await stored(id)).state, 7n);
  });
  it("invalidates a cancellation proposal when the delivery state changes", async function () {
    const id = await funded(); await escrow.proposeCancellation(id, 20);
    await escrow.connect(worker).submit(id, evidence);
    await assert.rejects(() => escrow.connect(worker).acceptCancellation(id, 20));
  });
  it("keeps deposits isolated across agreements", async function () {
    const first = await funded(101n); const second = await funded(202n);
    await escrow.connect(worker).submit(first, evidence); await escrow.approve(first);
    assert.equal(await escrow.totalEscrowed(), 202n);
    assert.equal(await token.balanceOf(await escrow.getAddress()), 202n);
    assert.equal((await stored(second)).state, 2n);
  });
  it("cancels unfunded terms without accessing another project's deposit", async function () {
    await funded(); const id = await create(); await escrow.connect(worker).cancelUnfunded(id);
    assert.equal(await escrow.totalEscrowed(), 101n);
    await assert.rejects(() => escrow.connect(worker).accept(id));
  });
  it("test assets can be claimed once per address", async function () {
    await assert.rejects(() => token.connect(client).claim());
    await token.connect(worker).claim();
    assert.equal(await token.balanceOf(worker.address), ethers.parseEther("10000"));
  });
});
